import { describe, expect, it } from 'vitest';
import { computeCpuInput, createCpuMemory } from './ai';
import {
  GuestInputGuard,
  HostSnapshotAuditor,
  sanitizeInputBits,
} from './anticheat';
import { SmashAudio } from './audio';
import {
  EMPTY_INPUT,
  createMatchWorld,
  createWorld,
  stepWorld,
} from './engine';
import { FIGHTER_LIST } from './fighters';
import { packInput, unpackInput } from './multiplayer';
import { getAltCoatForOrg } from './render';
import { STAGES, STAGE_LIST, getStagePlatforms } from './stage';
import type { InputFrame } from './types';

const runFrames = (
  world: ReturnType<typeof createWorld>,
  frames: number,
  p1: Partial<InputFrame> = {},
  p2: Partial<InputFrame> = {},
) => {
  const i1: InputFrame = { ...EMPTY_INPUT, ...p1 };
  const i2: InputFrame = { ...EMPTY_INPUT, ...p2 };
  for (let f = 0; f < frames; f++) {
    stepWorld(world, [i1, i2]);
  }
};

describe('AbakuaSmash engine', () => {
  it('charges and fires a Smash Attack and KOs a high-% opponent off-stage with Kill-Spark', () => {
    const world = createWorld('webkom', 'bedkom', 'cpu', 'easy', 3);
    world.phase = 'playing';
    world.countdownFrames = 0;

    // Position fighters in melee range near center stage, Bjarne at 120%
    world.players[0].x = 610;
    world.players[1].x = 675;
    world.players[1].damage = 120;

    // Hold Smash + Right for 22 frames -> enters smashcharge
    runFrames(world, 22, { right: true, smash: true });
    expect(world.players[0].state).toBe('smashcharge');
    expect(world.players[0].smashChargeFrames).toBeGreaterThan(15);

    // Release Smash -> unleashes PROD-KRÆSJ SMASH!
    let sawKillSpark = false;
    for (let f = 0; f < 110; f++) {
      stepWorld(world, [EMPTY_INPUT, EMPTY_INPUT]);
      if (world.killSparks.length > 0) sawKillSpark = true;
    }

    expect(sawKillSpark).toBe(true);
    expect(world.players[1].stocks).toBe(2);
    expect(world.players[0].kos).toBe(1);
  });

  it('does not preemptively KO at 65% from center stage, leaving room to recover', () => {
    const world = createWorld('webkom', 'bedkom', 'cpu', 'easy', 3);
    world.phase = 'playing';
    world.countdownFrames = 0;
    world.players[0].x = 610;
    world.players[1].x = 665;
    world.players[1].damage = 65;

    // Tap Side Normal at 65%
    runFrames(world, 2, { right: true, normal: true });
    runFrames(world, 60);

    expect(world.players[1].stocks).toBe(3);
  });

  it('scales knockback smoothly from 0% combo range to 65% mid range to 120% KO range', () => {
    const measureLaunchSpeed = (startPercent: number) => {
      const world = createWorld('webkom', 'bedkom', 'cpu', 'easy', 3);
      world.phase = 'playing';
      world.countdownFrames = 0;
      world.players[0].x = 610;
      world.players[1].x = 665;
      world.players[1].damage = startPercent;

      // Tap Side Normal (Laptop-sving)
      runFrames(world, 2, { right: true, normal: true });
      runFrames(world, 12);
      return Math.hypot(world.players[1].vx, world.players[1].vy);
    };

    const lowKb = measureLaunchSpeed(0);
    const midKb = measureLaunchSpeed(65);
    const highKb = measureLaunchSpeed(120);

    expect(lowKb).toBeGreaterThan(140);
    expect(lowKb).toBeLessThan(360);
    expect(midKb).toBeGreaterThan(lowKb * 1.4);
    expect(midKb).toBeLessThan(680);
    expect(highKb).toBeGreaterThan(midKb * 1.4);
    expect(highKb).toBeGreaterThan(700);
  });

  it('lets Grab beat Shield and executes directional throw', () => {
    const world = createWorld('webkom', 'bedkom', 'cpu', 'easy', 3);
    world.phase = 'playing';
    world.countdownFrames = 0;
    world.players[0].x = 610;
    world.players[1].x = 655;

    // P2 holds shield, P1 presses grab
    runFrames(world, 3, {}, { shield: true });
    expect(world.players[1].state).toBe('shield');

    runFrames(world, 2, { grab: true }, { shield: true });
    runFrames(world, 8, {}, { shield: true });
    expect(world.players[0].state).toBe('holding');
    expect(world.players[1].state).toBe('grabbed');

    // P1 throws Up
    runFrames(world, 10, { up: true }, {});
    expect(world.players[1].state).toBe('hitstun');
    expect(world.players[1].damage).toBeGreaterThanOrEqual(9);
  });

  it('triggers Perfect Shield (Parry) when raising shield right before impact', () => {
    const world = createWorld('webkom', 'bedkom', 'cpu', 'easy', 3);
    world.phase = 'playing';
    world.countdownFrames = 0;
    world.players[0].x = 610;
    world.players[1].x = 655;

    // P1 throws quick neutral jab (4f startup), P2 raises shield at frame 2
    runFrames(world, 2, { normal: true }, {});
    runFrames(world, 4, {}, { shield: true });

    expect(world.players[1].parries).toBe(1);
    expect(world.players[1].damage).toBe(0);
    expect(world.players[0].parryStunFrames).toBeGreaterThan(0);
  });

  it('includes all 11 Bodegaen fighters with complete 11-move kits', () => {
    expect(FIGHTER_LIST).toHaveLength(11);
    for (const f of FIGHTER_LIST) {
      const world = createWorld(f.id, 'bedkom', 'cpu', 'easy', 3);
      expect(world.players[0].def.name).toBe(f.name);
      expect(Object.keys(f.moves)).toHaveLength(11);
    }
  });

  it('gives Korrektur-Kristin Marth/Lucina tipper sweetspot, Dancing Blade 4-hit chain, Shield Breaker, and Dolphin Slash', () => {
    // 1. Tipper sweetspot deals more damage and knockback at tip distance than sourspot
    const testTip = (sep: number) => {
      const w = createWorld('readme', 'bedkom', 'cpu', 'easy', 3);
      w.phase = 'playing';
      w.countdownFrames = 0;
      w.players[0].x = 600;
      w.players[1].x = 600 + sep;
      w.players[1].damage = 40;
      runFrames(w, 2, { right: true, normal: true });
      runFrames(w, 12);
      return {
        dmg: w.players[1].damage - 40,
        kb: Math.hypot(w.players[1].vx, w.players[1].vy),
      };
    };

    const sour = testTip(42);
    const tip = testTip(86);
    expect(sour.dmg).toBeGreaterThanOrEqual(10); // Lucina-like reliable sourspot
    expect(tip.dmg).toBeGreaterThan(sour.dmg); // Marth tipper bonus!
    expect(tip.kb).toBeGreaterThan(sour.kb * 1.15);

    // 2. Shield Breaker (Neutral Power) shreds shield heavily
    const wShield = createWorld('readme', 'bedkom', 'cpu', 'easy', 3);
    wShield.phase = 'playing';
    wShield.countdownFrames = 0;
    wShield.players[0].x = 600;
    wShield.players[1].x = 675;
    runFrames(wShield, 2, { power: true }, { shield: true });
    runFrames(wShield, 18, {}, { shield: true });
    expect(wShield.players[1].shieldHp).toBeLessThan(45);

    // 3. Dancing Blade (Side Power) chains up to 4 hits
    const wDance = createWorld('readme', 'bedkom', 'cpu', 'easy', 3);
    wDance.phase = 'playing';
    wDance.countdownFrames = 0;
    runFrames(wDance, 2, { right: true, power: true });
    expect(wDance.players[0].danceStep).toBe(1);
    runFrames(wDance, 8);
    runFrames(wDance, 2, { right: true, power: true });
    expect(wDance.players[0].danceStep).toBe(2);
    runFrames(wDance, 8);
    runFrames(wDance, 2, { right: true, power: true });
    expect(wDance.players[0].danceStep).toBe(3);
    runFrames(wDance, 8);
    runFrames(wDance, 2, { right: true, power: true });
    expect(wDance.players[0].danceStep).toBe(0);
    expect(wDance.players[0].lastMoveLabel).toContain('Dansepenn');

    // 4. Dolphin Slash (Up Power) grants startup invincibility and rapid vertical launch
    const wDolphin = createWorld('readme', 'bedkom', 'cpu', 'easy', 3);
    wDolphin.phase = 'playing';
    wDolphin.countdownFrames = 0;
    runFrames(wDolphin, 1, { up: true, power: true });
    expect(wDolphin.players[0].invulnFrames).toBeGreaterThanOrEqual(5);
    runFrames(wDolphin, 5);
    expect(wDolphin.players[0].vy).toBeLessThan(-500);
  });

  it('gives Rigge-Rune 2-5 short-range shotgun pellets with a 4-shell ammo and reload system', () => {
    const world = createWorld('arrkom', 'bedkom', 'cpu', 'easy', 3);
    world.phase = 'playing';
    world.countdownFrames = 0;

    expect(world.players[0].ammo).toBe(4);
    expect(world.players[0].maxAmmo).toBe(4);

    // Fire 4 shots and verify each spawns 2..5 short-range pellets and consumes 1 shell
    for (let shot = 0; shot < 4; shot++) {
      world.projectiles = [];
      runFrames(world, 2, { power: true });
      runFrames(world, 10);
      expect(world.projectiles.length).toBeGreaterThanOrEqual(2);
      expect(world.projectiles.length).toBeLessThanOrEqual(5);
      expect(world.players[0].ammo).toBe(3 - shot);
      // Pellets expire quickly (short shotgun range!)
      runFrames(world, 22);
      expect(world.projectiles.length).toBe(0);
    }

    // At 0 ammo, pressing Neutral Power pumps reload (+2 shells) instead of firing
    expect(world.players[0].ammo).toBe(0);
    runFrames(world, 2, { power: true });
    runFrames(world, 26);
    expect(world.projectiles.length).toBe(0);
    expect(world.players[0].ammo).toBe(2);

    // Passive reload tops up shells over time
    runFrames(world, 190);
    expect(world.players[0].ammo).toBe(4);
  });

  it('gives fighters distinct recovery mechanics (teleport, hover, 2-stage, aimable, aether slam)', () => {
    // 1. Blitz-Benedikte teleports right+up in a flash
    const wTp = createWorld('pr', 'bedkom', 'cpu', 'easy', 3);
    wTp.phase = 'playing';
    wTp.countdownFrames = 0;
    const startX = wTp.players[0].x;
    const startY = wTp.players[0].y;
    runFrames(wTp, 1, { up: true, right: true, power: true });
    runFrames(wTp, 10, { up: true, right: true });
    expect(wTp.players[0].x).toBeGreaterThan(startX + 120);
    expect(wTp.players[0].y).toBeLessThan(startY - 120);

    // 2. Bedpres-Bjarne Pizza-helikopter sustains smooth hover ascent
    const wHeli = createWorld('bedkom', 'readme', 'cpu', 'easy', 3);
    wHeli.phase = 'playing';
    wHeli.countdownFrames = 0;
    runFrames(wHeli, 2, { up: true, power: true });
    runFrames(wHeli, 16, { right: true });
    expect(wHeli.players[0].vy).toBeLessThan(-200);
    expect(wHeli.players[0].vx).toBeGreaterThan(100);

    // 3. Styreleder-Sverre (DK archetype) Spinning Kong Up-Power glides far horizontally with super armor
    const wDk = createWorld('hs', 'bedkom', 'cpu', 'easy', 3);
    wDk.phase = 'playing';
    wDk.countdownFrames = 0;
    runFrames(wDk, 2, { up: true, power: true });
    runFrames(wDk, 14, { right: true });
    expect(wDk.players[0].vx).toBeGreaterThan(220);
    expect(wDk.players[0].vy).toBeLessThan(-100);
    expect(wDk.players[0].move?.superArmor).toBe(true);
  });

  it('gives fighters distinct Smash archetypes (Fox reflector, Bowser command grab, Kirby 3 jumps, Lucario aura)', () => {
    // 1. Prod-Petter (Fox) Down-Power reflects incoming projectile back at 1.4x speed
    const wRef = createWorld('webkom', 'labamba', 'cpu', 'easy', 3);
    wRef.phase = 'playing';
    wRef.countdownFrames = 0;
    wRef.players[0].x = 600;
    wRef.players[1].x = 760;
    wRef.players[1].facing = -1;
    // Sigrid fires Hodeskudd bullet left toward Petter
    runFrames(wRef, 2, {}, { power: true });
    runFrames(wRef, 8);
    expect(wRef.projectiles.length).toBe(1);
    expect(wRef.projectiles[0].owner).toBe(1);
    wRef.projectiles[0].x = 685; // approaching Petter just in time for 3f Shine reflector
    runFrames(wRef, 5, { down: true, power: true }, {});
    expect(wRef.projectiles[0].owner).toBe(0);
    expect(wRef.projectiles[0].vx).toBeGreaterThan(900);

    // 2. Bedpres-Bjarne (Bowser) Side-Power Command Grab beats full Shield
    const wGrab = createWorld('bedkom', 'readme', 'cpu', 'easy', 3);
    wGrab.phase = 'playing';
    wGrab.countdownFrames = 0;
    wGrab.players[0].x = 600;
    wGrab.players[1].x = 665;
    runFrames(wGrab, 2, { right: true, power: true }, { shield: true });
    runFrames(wGrab, 14, {}, { shield: true });
    expect(wGrab.players[1].damage).toBeGreaterThanOrEqual(16);
    expect(wGrab.players[1].state).toBe('hitstun');

    // 3. Kakao-Kari (Kirby/Puff) has 3 midair jumps
    const wKari = createWorld('koskom', 'bedkom', 'cpu', 'easy', 3);
    expect(wKari.players[0].jumpsLeft).toBe(3);

    // 4. Gamle-Geir (Lucario) Veteran Aura deals more damage at 100% than at 0%
    const geirHit = (selfDmg: number) => {
      const w = createWorld('backup', 'bedkom', 'cpu', 'easy', 3);
      w.phase = 'playing';
      w.countdownFrames = 0;
      w.players[0].x = 600;
      w.players[0].damage = selfDmg;
      w.players[1].x = 655;
      runFrames(w, 2, { right: true, normal: true });
      runFrames(w, 12);
      return w.players[1].damage;
    };
    expect(geirHit(100)).toBeGreaterThan(geirHit(0));
  });

  it('supports up to 8 players across selectable maps and declares the last survivor winner', () => {
    const configs = FIGHTER_LIST.slice(0, 8).map((f, i) => ({
      id: i + 1,
      name: `Spiller ${i + 1}`,
      fighterId: f.id,
      isCpu: i > 0,
    }));
    const world = createMatchWorld(configs, 'online', 'easy', 2, 'twin');
    expect(world.players).toHaveLength(8);
    expect(world.mapId).toBe('twin');
    expect(STAGES[world.mapId].platforms.length).toBe(6);

    world.phase = 'playing';
    world.countdownFrames = 0;
    // Eliminate players 1..7 to verify FFA last-standing finish
    for (let i = 1; i < 8; i++) {
      world.players[i].stocks = 1;
      world.players[i].y = 1200; // below bottom blast zone
    }
    stepWorld(
      world,
      Array.from({ length: 8 }, () => EMPTY_INPUT),
    );
    expect(world.phase).toBe('finished');
    expect(world.winner).toBe(0);
  });

  it('packs and unpacks all input buttons losslessly', () => {
    const sample: InputFrame = {
      left: true,
      right: false,
      up: true,
      down: false,
      jump: true,
      normal: false,
      power: true,
      smash: true,
      shield: false,
      grab: true,
      tilt: true,
      stickUp: false,
    };
    expect(unpackInput(packInput(sample))).toEqual(sample);
    expect(unpackInput(packInput(EMPTY_INPUT))).toEqual(EMPTY_INPUT);
  });

  it('crouches on solid ground and fast-falls cleanly in midair like Smash', () => {
    const world = createWorld('readme', 'bedkom', 'cpu', 'easy', 3);
    world.phase = 'playing';
    world.countdownFrames = 0;

    // Grounded Down enters crouch
    runFrames(world, 6, { down: true });
    expect(world.players[0].state).toBe('crouch');

    // Release Down, jump into midair, hold Down through apex -> activates fast-fall cleanly
    runFrames(world, 2, {});
    runFrames(world, 6, { jump: true });
    expect(world.players[0].grounded).toBe(false);

    // Hold Down while rising -> snaps to fastFall once vy >= 0
    let sawFastFall = false;
    for (let f = 0; f < 40; f++) {
      stepWorld(world, [{ ...EMPTY_INPUT, down: true }, EMPTY_INPUT]);
      if (world.players[0].fastFalling) {
        sawFastFall = true;
        expect(world.players[0].vy).toBeGreaterThanOrEqual(
          world.players[0].def.stats.fastFall * 0.95,
        );
        break;
      }
    }
    expect(sawFastFall).toBe(true);
  });

  it('uses distinct Neutral Air vs Grounded Neutral and lets Neutral Power charge', () => {
    // 1. Kristin Neutral Air (Sirkelkutt) differs from Grounded Neutral (Presisjonsstikk)
    const wAir = createWorld('readme', 'bedkom', 'cpu', 'easy', 3);
    wAir.phase = 'playing';
    wAir.countdownFrames = 0;
    runFrames(wAir, 2, { normal: true });
    expect(wAir.players[0].lastMoveLabel).toBe('Presisjonsstikk');

    runFrames(wAir, 20);
    runFrames(wAir, 6, { jump: true });
    runFrames(wAir, 2, { normal: true });
    expect(wAir.players[0].lastMoveLabel).toBe('Sirkelkutt');
    expect(wAir.players[0].move?.visual).toBe('nair_sword');

    // 2. Charging Kristin Neutral Power (Skjoldknuser) shatters a full 100-HP shield
    const wCharge = createWorld('readme', 'bedkom', 'cpu', 'easy', 3);
    wCharge.phase = 'playing';
    wCharge.countdownFrames = 0;
    wCharge.players[0].x = 600;
    wCharge.players[1].x = 672;
    runFrames(wCharge, 52, { power: true }, {});
    expect(wCharge.players[0].state).toBe('powercharge');
    expect(wCharge.players[0].powerChargeFrames).toBeGreaterThan(35);
    // Hold shield BEFORE release so it is normal shield (not 7f parry)
    runFrames(wCharge, 10, { power: true }, { shield: true });
    runFrames(wCharge, 16, {}, { shield: true });
    expect(wCharge.players[1].state).toBe('shieldbreak');
  });

  it('gives Blitz-Benedikte camera-flash stun, Kakao-Kari burning+blinding cocoa, and unique non-projectile Neutral Powers', () => {
    // 1. Blitz-Benedikte Neutral Power (Blits!) stuns opponent once, then cannot chain-stun during immunity
    const wStun = createWorld('pr', 'bedkom', 'cpu', 'easy', 3);
    wStun.phase = 'playing';
    wStun.countdownFrames = 0;
    wStun.players[0].x = 600;
    wStun.players[1].x = 665;
    runFrames(wStun, 2, { power: true });
    runFrames(wStun, 12);
    expect(wStun.projectiles).toHaveLength(0);
    expect(wStun.players[1].state).toBe('stunned');
    expect(wStun.players[1].stunFrames).toBeGreaterThan(20);

    // Trying to chain Blits! again while stunned or on immunity knocks opponent away instead of re-stunning
    runFrames(wStun, 20);
    wStun.players[1].x = 665;
    runFrames(wStun, 2, { power: true });
    runFrames(wStun, 12);
    expect(wStun.players[1].state).toBe('hitstun');
    expect(wStun.players[1].stunImmuneFrames).toBeGreaterThan(100);

    // 2. Kakao-Kari hot cocoa burns over time & blinds target
    const wBurn = createWorld('koskom', 'bedkom', 'cpu', 'easy', 3);
    wBurn.phase = 'playing';
    wBurn.countdownFrames = 0;
    wBurn.players[0].x = 580;
    wBurn.players[1].x = 690;
    runFrames(wBurn, 2, { power: true });
    runFrames(wBurn, 30);
    expect(wBurn.players[1].burnFrames).toBeGreaterThan(100);
    expect(wBurn.players[1].blindFrames).toBeGreaterThan(60);
    const dmgAfterHit = wBurn.players[1].damage;
    runFrames(wBurn, 65);
    expect(wBurn.players[1].damage).toBeGreaterThan(dmgAfterHit);

    // 3. Prod-Petter Hotfix i prod grants Overclock buff (0 projectiles)
    const wPetter = createWorld('webkom', 'bedkom', 'cpu', 'easy', 3);
    wPetter.phase = 'playing';
    wPetter.countdownFrames = 0;
    runFrames(wPetter, 2, { power: true });
    runFrames(wPetter, 15);
    expect(wPetter.projectiles).toHaveLength(0);
    expect(wPetter.players[0].overclockFrames).toBeGreaterThan(150);

    // 4. Bedpres-Bjarne heals freely, Gamle-Geir only when the hit lands (0 projectiles)
    for (const id of ['bedkom', 'backup'] as const) {
      const wHeal = createWorld(id, 'readme', 'cpu', 'easy', 3);
      wHeal.phase = 'playing';
      wHeal.countdownFrames = 0;
      wHeal.players[0].damage = 40;
      runFrames(wHeal, 2, { power: true });
      runFrames(wHeal, 18);
      expect(wHeal.projectiles).toHaveLength(0);
      if (id === 'bedkom') expect(wHeal.players[0].damage).toBeLessThan(40);
      else expect(wHeal.players[0].damage).toBe(40);
    }

    // 5. Styreleder-Sverre Saken er avgjort & Budsjett-Berit Overføring spawn 0 projectiles
    for (const id of ['hs', 'bankkom'] as const) {
      const wMelee = createWorld(id, 'readme', 'cpu', 'easy', 3);
      wMelee.phase = 'playing';
      wMelee.countdownFrames = 0;
      wMelee.players[0].x = 600;
      wMelee.players[1].x = 655;
      runFrames(wMelee, 2, { power: true });
      runFrames(wMelee, 18);
      expect(wMelee.projectiles).toHaveLength(0);
      expect(wMelee.players[1].damage).toBeGreaterThan(0);
    }
  });

  it('sanitizes SOCD and catches guest macro/flood cheats and host snapshot tampering', () => {
    // 1. SOCD & 12-bit mask sanitization
    expect(sanitizeInputBits(1 | 2 | 16)).toBe(16); // left+right cancels, jump preserved
    expect(sanitizeInputBits(4 | 8 | 32)).toBe(32); // up+down cancels, normal preserved
    expect(sanitizeInputBits(0xffff)).toBe(0xff0); // high bits stripped, SOCD cancels 1|2|4|8

    // 2. GuestInputGuard allows normal inputs, catches macro/turbo spam & protocol forgery
    const guard = new GuestInputGuard();
    const ok = guard.validateInput(7, 32, 1000);
    expect(ok.accepted).toBe(true);
    expect(ok.kick).toBe(false);

    let kicked = false;
    for (let i = 0; i < 65; i++) {
      // Alternating Normal press/release 30+ times inside 1 second = turbo macro!
      const res = guard.validateInput(7, i % 2 === 0 ? 32 : 0, 1000 + i * 10);
      if (res.kick) kicked = true;
    }
    expect(kicked).toBe(true);

    const proto = guard.recordProtocolViolation(9);
    expect(proto.kick).toBe(true);
    expect(proto.violation.code).toBe('PROTOCOL_TAMPER');

    // 3. HostSnapshotAuditor catches illegal stock gain, fake winner, illegal heal, stat tamper, and speed-hack
    const basePlayer = (overrides = {}) => ({
      fighterId: 'readme' as const,
      x: 640,
      y: 470,
      vx: 0,
      vy: 0,
      damage: 20,
      stocks: 3,
      shieldHp: 100,
      state: 'idle' as const,
      invulnFrames: 0,
      ammo: 0,
      maxAmmo: 0,
      ...overrides,
    });

    const auditor = new HostSnapshotAuditor();
    expect(
      auditor.audit(
        {
          frame: 100,
          phase: 'playing',
          winner: null,
          players: [basePlayer(), basePlayer({ x: 720 })],
        },
        10_000,
      ),
    ).toBeNull();

    // Illegal heal on non-healer Korrektur-Kristin
    const healCheat = auditor.audit(
      {
        frame: 102,
        phase: 'playing',
        winner: null,
        players: [basePlayer({ damage: 0 }), basePlayer({ x: 720 })],
      },
      10_033,
    );
    expect(healCheat?.code).toBe('ILLEGAL_HEAL');
    expect(auditor.tainted).toBe(true);

    // Fake winner while both players have stocks
    auditor.reset();
    const fakeWin = auditor.audit(
      {
        frame: 200,
        phase: 'finished',
        winner: 0,
        players: [basePlayer(), basePlayer({ x: 720 })],
      },
      20_000,
    );
    expect(fakeWin?.code).toBe('FAKE_WINNER');

    // Clock speed-hack (> 88 fps over 3 seconds)
    auditor.reset();
    auditor.audit(
      {
        frame: 100,
        phase: 'playing',
        winner: null,
        players: [basePlayer(), basePlayer({ x: 720 })],
      },
      30_000,
    );
    const speedHack = auditor.audit(
      {
        frame: 420, // +320 frames in 2.6s = ~123 FPS!
        phase: 'playing',
        winner: null,
        players: [basePlayer(), basePlayer({ x: 720 })],
      },
      32_600,
    );
    expect(speedHack?.code).toBe('CLOCK_SPEEDHACK');
  });

  it('produces identical deterministic Rigge-Rune pellets for the same match seed and supports coyote jump', () => {
    const configs = [
      { id: 1, name: 'P1', fighterId: 'arrkom' as const, isCpu: false },
      { id: 2, name: 'P2', fighterId: 'bedkom' as const, isCpu: false },
    ];
    const w1 = createMatchWorld(
      configs,
      'online',
      'easy',
      3,
      'battlefield',
      9001,
    );
    const w2 = createMatchWorld(
      configs,
      'online',
      'easy',
      3,
      'battlefield',
      9001,
    );
    w1.phase = 'playing';
    w2.phase = 'playing';
    w1.countdownFrames = 0;
    w2.countdownFrames = 0;

    runFrames(w1, 2, { power: true });
    runFrames(w1, 10);
    runFrames(w2, 2, { power: true });
    runFrames(w2, 10);
    expect(w1.projectiles.length).toBe(w2.projectiles.length);
    expect(w1.projectiles.map((p) => p.vy)).toEqual(
      w2.projectiles.map((p) => p.vy),
    );

    // Coyote jump: walking off stage edge grants brief ground-jump grace window
    const wCoyote = createWorld('readme', 'bedkom', 'cpu', 'easy', 3);
    wCoyote.phase = 'playing';
    wCoyote.countdownFrames = 0;
    wCoyote.players[0].x = 1095; // right past main stage edge (mainRight=1090)
    runFrames(wCoyote, 1, { right: true });
    expect(wCoyote.players[0].grounded).toBe(false);
    expect(wCoyote.players[0].coyoteFrames).toBeGreaterThan(0);
    runFrames(wCoyote, 2, { jump: true });
    expect(wCoyote.players[0].state).toBe('jumpsquat');
    expect(wCoyote.players[0].jumpsLeft).toBe(1); // still kept double jump!
  });

  it('assigns distinct alternate colors in mirror matches, supports Melee wavedashing, and moves players on train and moving maps', () => {
    // 1. Mirror match alt palettes (3 Korrektur-Kristins get distinct altPaletteIndex 0, 1, 2)
    const mirror = createMatchWorld(
      [
        { id: 1, name: 'P1', fighterId: 'readme', isCpu: false },
        { id: 2, name: 'P2', fighterId: 'readme', isCpu: false },
        { id: 3, name: 'P3', fighterId: 'readme', isCpu: false },
      ],
      'online',
      'easy',
      3,
      'grand',
    );
    expect(mirror.players.map((p) => p.altPaletteIndex)).toEqual([0, 1, 2]);
    const alt1 = getAltCoatForOrg('readme', 1);
    const alt2 = getAltCoatForOrg('readme', 2);
    expect(alt1?.color).not.toBe(alt2?.color);
    expect(alt1?.color).not.toBe('#2482eb');

    // 2. Melee Wavedash: Jump -> buffered Shield + Down + Right triggers ground wavedash slide!
    const wWave = createWorld('readme', 'bedkom', 'cpu', 'easy', 3);
    wWave.phase = 'playing';
    wWave.countdownFrames = 0;
    const startX = wWave.players[0].x;
    runFrames(wWave, 1, { jump: true });
    expect(wWave.players[0].state).toBe('jumpsquat');
    runFrames(wWave, 5, { right: true, down: true, shield: true });
    let sawWavedash = false;
    for (let f = 0; f < 10; f++) {
      stepWorld(wWave, [EMPTY_INPUT, EMPTY_INPUT]);
      if (wWave.players[0].state === 'wavedash') {
        sawWavedash = true;
        expect(wWave.players[0].vx).toBeGreaterThan(350);
      }
    }
    expect(sawWavedash).toBe(true);
    expect(wWave.players[0].x).toBeGreaterThan(startX + 45);

    // 3. Large & moving stages (6 total, including Storhallen, Sveveøyer, and Spirit Tracks Juleekspressen)
    expect(STAGE_LIST).toHaveLength(6);
    expect(STAGES.grand.mainWidth).toBeGreaterThan(1000);

    // Spirit Tracks train: caboose detaches backward over time & carries grounded players with it!
    const wTrain = createWorld('readme', 'bedkom', 'cpu', 'easy', 3, 'train');
    wTrain.phase = 'playing';
    wTrain.countdownFrames = 0;
    const cab0 = getStagePlatforms(STAGES.train, 0).find(
      (pl) => pl.id === 'train-caboose',
    );
    const cabLater = getStagePlatforms(STAGES.train, 120).find(
      (pl) => pl.id === 'train-caboose',
    );
    expect(cab0 && cabLater && cabLater.x < cab0.x - 40).toBe(true);

    // Place P1 on the caboose and confirm P1 rides backward smoothly with the detaching car!
    wTrain.players[0].x = 240;
    wTrain.players[0].y = 536;
    wTrain.players[0].grounded = true;
    wTrain.players[0].ridingPlatformId = 'train-caboose';
    const xBeforeRide = wTrain.players[0].x;
    runFrames(wTrain, 80);
    expect(wTrain.players[0].x).toBeLessThan(xBeforeRide - 20);
    expect(wTrain.players[0].grounded).toBe(true);
  });

  it('has CPU bots jump over detached train gaps, reflect incoming projectiles, and play audio safely', () => {
    // 1. CPU on detached train caboose jumps when heading right across the open gap
    const wTrain = createWorld('readme', 'bedkom', 'cpu', 'hard', 3, 'train');
    wTrain.phase = 'playing';
    wTrain.countdownFrames = 0;
    wTrain.frame = 120; // caboose is detached backward, leaving gap around x = 350..420
    const cab = getStagePlatforms(STAGES.train, 120).find(
      (pl) => pl.id === 'train-caboose',
    );
    expect(cab).toBeDefined();
    wTrain.players[0].x = 760;
    wTrain.players[0].y = 536;
    wTrain.players[1].x = (cab?.x ?? 200) + (cab?.w ?? 200) - 18;
    wTrain.players[1].y = 536;
    wTrain.players[1].grounded = true;
    const cpuMem = createCpuMemory();
    const cpuInput = computeCpuInput(wTrain, 1, cpuMem);
    expect(cpuInput.jump).toBe(true);

    // 2. Hard CPU playing Prod-Petter activates Brannmur-refleks against incoming projectile
    const wRef = createWorld('labamba', 'webkom', 'cpu', 'hard', 3);
    wRef.phase = 'playing';
    wRef.countdownFrames = 0;
    wRef.players[0].x = 420;
    wRef.players[1].x = 640;
    wRef.projectiles.push({
      id: 1,
      owner: 0,
      x: 560,
      y: 440,
      vx: 720,
      vy: 0,
      radius: 10,
      damage: 8,
      baseKb: 180,
      kbGrowth: 0.7,
      angleDeg: 40,
      gravity: 0,
      life: 40,
      maxLife: 40,
      shieldDamage: 8,
      hitstop: 4,
      rotation: 0,
      color: '#ffcf3a',
      kind: 'bullet',
    });
    let reflected = false;
    for (let i = 0; i < 30; i++) {
      const refInput = computeCpuInput(wRef, 1, createCpuMemory());
      if (refInput.down && refInput.power) {
        reflected = true;
        break;
      }
    }
    expect(reflected).toBe(true);

    // 3. SmashAudio safely handles every SoundEvent even without WebAudio AudioContext
    const audio = new SmashAudio();
    for (const ev of [
      'jump',
      'wavedash',
      'shotgun',
      'reflect',
      'heal',
      'stun',
      'tipper',
      'smash_hit',
      'ko',
      'win',
    ] as const) {
      expect(() => audio.play(ev)).not.toThrow();
    }
  });
});
