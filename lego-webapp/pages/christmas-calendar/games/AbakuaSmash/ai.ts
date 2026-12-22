import { EMPTY_INPUT } from './engine';
import { STAGES, STAGE_CENTER_X, getStagePlatforms } from './stage';
import type { Difficulty, InputFrame, SmashWorld } from './types';

type CpuMemory = {
  decisionTimer: number;
  shieldTimer: number;
  smashHoldTimer: number;
  desiredDir: -1 | 0 | 1;
  throwDir: 'left' | 'right' | 'up' | 'down';
};

const DIFF_CONFIG: Record<
  Difficulty,
  {
    reactRate: number;
    shieldChance: number;
    dodgeChance: number;
    grabChance: number;
    attackFreq: number;
    edgeguard: boolean;
  }
> = {
  easy: {
    reactRate: 0.35,
    shieldChance: 0.14,
    dodgeChance: 0.12,
    grabChance: 0.15,
    attackFreq: 0.42,
    edgeguard: false,
  },
  medium: {
    reactRate: 0.65,
    shieldChance: 0.36,
    dodgeChance: 0.32,
    grabChance: 0.4,
    attackFreq: 0.68,
    edgeguard: true,
  },
  hard: {
    reactRate: 0.9,
    shieldChance: 0.56,
    dodgeChance: 0.52,
    grabChance: 0.65,
    attackFreq: 0.88,
    edgeguard: true,
  },
};

export const createCpuMemory = (): CpuMemory => ({
  decisionTimer: 0,
  shieldTimer: 0,
  smashHoldTimer: 0,
  desiredDir: 0,
  throwDir: 'up',
});

export const computeCpuInput = (
  world: SmashWorld,
  slot: number,
  mem: CpuMemory,
): InputFrame => {
  const input: InputFrame = { ...EMPTY_INPUT };
  const me = world.players[slot];
  if (
    !me ||
    world.phase !== 'playing' ||
    me.state === 'respawn' ||
    me.stocks <= 0
  ) {
    return input;
  }

  // Target nearest alive opponent (works for 2-8 players)
  const opponents = world.players.filter(
    (p) => p.slot !== slot && p.stocks > 0 && p.x > -4000,
  );
  if (opponents.length === 0) return input;
  let foe = opponents[0];
  let bestDist = Math.hypot(foe.x - me.x, foe.y - me.y);
  for (let i = 1; i < opponents.length; i++) {
    const d = Math.hypot(opponents[i].x - me.x, opponents[i].y - me.y);
    if (d < bestDist) {
      bestDist = d;
      foe = opponents[i];
    }
  }

  if (world.orb && !me.hasSuper) {
    const { x, y } = world.orb;
    if (Math.hypot(x - me.x, y - me.y) < 420) {
      foe = { ...foe, x, y: y + 30, state: 'idle', damage: 0 };
    }
  }

  const stage = STAGES[world.mapId];
  const livePlatforms = getStagePlatforms(
    stage,
    world.frame,
    world.bridgeTimer,
  );
  const cfg = DIFF_CONFIG[world.difficulty];

  // 0. If currently charging a Kraftslag or Neutral Power, hold briefly then release!
  if (me.state === 'smashcharge') {
    if (mem.smashHoldTimer > 0 && Math.abs(foe.x - me.x) < 110) {
      mem.smashHoldTimer--;
      input.smash = true;
    }
    return input;
  }
  if (me.state === 'powercharge') {
    if (me.powerChargeFrames < 18 && Math.abs(foe.x - me.x) < 140) {
      input.power = true;
    }
    return input;
  }

  // 1. Holding foe → pummel once then throw!
  if (me.state === 'holding') {
    if (me.stateFrame < 10 && me.pummelCooldown === 0) {
      input.normal = true;
    } else if (me.stateFrame >= 12) {
      // Throw toward nearest ledge if foe has high %, otherwise up-throw!
      if (foe.damage > 70) {
        const nearRight = me.x > STAGE_CENTER_X;
        input[nearRight ? 'right' : 'left'] = true;
      } else {
        input[mem.throwDir] = true;
      }
    }
    return input;
  }

  // 2. On Ledge → recover cleanly onto stage!
  if (me.state === 'ledge') {
    if (me.stateFrame >= 12) {
      const r = Math.random();
      if (Math.abs(foe.x - me.x) < 90 && r < 0.45) {
        input.normal = true; // ledge attack
      } else if (r < 0.72) {
        input.jump = true; // ledge jump
      } else {
        if (me.ledgeSide === -1) input.right = true;
        else input.left = true;
      }
    }
    return input;
  }

  // 3. Hitstun → smart DI inward toward stage!
  if (me.state === 'hitstun') {
    if (me.x < STAGE_CENTER_X) input.right = true;
    else input.left = true;
    input.up = true;
    return input;
  }

  // 4. OFF-STAGE & PIT-GAP RECOVERY PRIORITY (handles Spirit Tracks detached train car gaps too!)
  const hasGroundBelow = livePlatforms.some(
    (pl) => me.x >= pl.x - 10 && me.x <= pl.x + pl.w + 10 && pl.y >= me.y - 12,
  );
  const offLeft = me.x < stage.mainLeft - 10;
  const offRight = me.x > stage.mainRight + 10;
  const overPit = !me.grounded && !hasGroundBelow;

  if ((offLeft || offRight || overPit) && !me.grounded) {
    // Steer toward nearest solid platform center!
    const solidPlats = livePlatforms.filter(
      (pl) => pl.solid && pl.id !== 'ship-land',
    );
    let targetX = STAGE_CENTER_X;
    let bestPlatDist = Infinity;
    for (const sp of solidPlats) {
      const cx = sp.x + sp.w / 2;
      const d = Math.abs(cx - me.x);
      if (d < bestPlatDist) {
        bestPlatDist = d;
        targetX = cx;
      }
    }
    const towardStage = me.x < targetX ? 'right' : 'left';
    input[towardStage] = true;

    // Swimming: jump out again before drowning
    if (stage.waterY && me.y > stage.waterY) {
      input.jump = !me.prevInput.jump;
      return input;
    }

    // Air dodge incoming edgeguard
    if (
      !me.airDodgeUsed &&
      foe.state === 'attack' &&
      Math.hypot(foe.x - me.x, foe.y - me.y) < 110 &&
      Math.random() < cfg.dodgeChance
    ) {
      input.shield = true;
      input.up = true;
      return input;
    }

    // Use double/extra jump when falling near or below deck level
    if (me.y > stage.mainFloorY - 12 && me.vy > 40 && me.jumpsLeft > 0) {
      input.jump = !me.prevInput.jump;
      return input;
    }

    // Use Up-Power recovery when out of jumps & low!
    if (me.y > stage.mainFloorY + 20 && me.vy > 0 && me.jumpsLeft === 0) {
      input.up = true;
      input.power = !me.prevInput.power;
      return input;
    }
    return input;
  }

  // 5. Defensive reactions: Shield / Roll / Counter incoming attacks or projectiles!
  if (mem.shieldTimer > 0) {
    mem.shieldTimer--;
    input.shield = true;
    if (mem.shieldTimer === 4 && Math.random() < cfg.dodgeChance) {
      input.down = true; // spot dodge
    }
    return input;
  }

  const dx = foe.x - me.x;
  const dy = foe.y - me.y;
  const absX = Math.abs(dx);
  const dist = Math.hypot(dx, dy);

  const superRange = me.def.moves.super.projectile
    ? 380
    : me.def.moves.super.hitbox.r * 0.85;
  if (me.hasSuper && absX < superRange && Math.abs(dy) < 80) {
    input.power = !me.prevInput.power;
    return input;
  }

  const incomingProj = world.projectiles.some(
    (pr) =>
      pr.owner !== me.slot && Math.hypot(pr.x - me.x, pr.y - (me.y - 30)) < 115,
  );
  const incomingThreat = (foe.state === 'attack' && dist < 115) || incomingProj;

  if (
    incomingThreat &&
    me.grounded &&
    me.shieldHp > 28 &&
    mem.decisionTimer <= 0
  ) {
    mem.decisionTimer = 14;
    const roll = Math.random();
    if (
      incomingProj &&
      me.def.moves.powerDown.isReflector &&
      roll < cfg.reactRate * 0.7
    ) {
      // Fox/Sigrid reflector bounces incoming projectiles!
      input.down = true;
      input.power = true;
      return input;
    }
    if (me.def.moves.powerDown.isCounter && roll < cfg.dodgeChance * 0.45) {
      // Counter fighters (Petter, Kristin, Geir, Berit)
      input.down = true;
      input.power = true;
      return input;
    }
    if (roll < cfg.shieldChance) {
      mem.shieldTimer = 10 + Math.floor(Math.random() * 10);
      input.shield = true;
      return input;
    }
    if (roll < cfg.shieldChance + cfg.dodgeChance) {
      input.shield = true;
      input[dx > 0 ? 'right' : 'left'] = true; // roll behind foe!
      return input;
    }
  }

  // 6. Decision throttle for natural human-like pacing
  if (mem.decisionTimer > 0) {
    mem.decisionTimer--;
    if (mem.desiredDir < 0) input.left = true;
    else if (mem.desiredDir > 0) input.right = true;
    return input;
  }

  // Don't suicide off-stage if edgeguard is disabled
  const foeOffStage =
    foe.x < stage.mainLeft - 18 || foe.x > stage.mainRight + 18;
  if (foeOffStage && !cfg.edgeguard) {
    const towardCenter =
      me.x < STAGE_CENTER_X - 40 ? 1 : me.x > STAGE_CENTER_X + 40 ? -1 : 0;
    mem.desiredDir = towardCenter;
    if (towardCenter < 0) input.left = true;
    if (towardCenter > 0) input.right = true;
    // Toss a projectile from safety!
    if (Math.random() < 0.08) {
      input[dx >= 0 ? 'right' : 'left'] = true;
      input.power = true;
      mem.decisionTimer = 26;
    }
    return input;
  }

  // Face & approach target (jump over train-car gaps instead of walking into them!)
  const dirToFoe: -1 | 1 = dx >= 0 ? 1 : -1;
  mem.desiredDir = absX > 52 ? dirToFoe : 0;
  if (mem.desiredDir < 0) input.left = true;
  if (mem.desiredDir > 0) input.right = true;

  if (me.grounded && mem.desiredDir !== 0) {
    const aheadX = me.x + mem.desiredDir * 44;
    const groundAhead = livePlatforms.some(
      (pl) =>
        aheadX >= pl.x && aheadX <= pl.x + pl.w && Math.abs(pl.y - me.y) < 34,
    );
    const dir = mem.desiredDir;
    const inside = aheadX > stage.mainLeft && aheadX < stage.mainRight;
    const canJumpGap = livePlatforms.some((pl) => {
      const gap = dir > 0 ? pl.x - me.x : me.x - pl.x - pl.w;
      return gap > 0 && gap < 300;
    });
    if (!groundAhead && inside && !canJumpGap) {
      mem.desiredDir = 0;
      input.left = false;
      input.right = false;
      return input;
    }
    if (!groundAhead && absX > 70) {
      input.jump = true;
      mem.decisionTimer = 10;
      return input;
    }
  }

  // Jump up if foe is significantly higher
  if (
    dy < -75 &&
    absX < 180 &&
    (me.grounded || (me.jumpsLeft > 0 && me.vy > 0))
  ) {
    input.jump = true;
    mem.decisionTimer = 10;
    return input;
  }

  // Drop through platform if foe is below
  if (dy > 65 && me.grounded && me.onPlatform) {
    input.down = true;
    mem.decisionTimer = 12;
    return input;
  }

  const edgeRoom =
    dirToFoe > 0 ? stage.mainRight - me.x : me.x - stage.mainLeft;
  const canDash =
    edgeRoom > 240 || !me.def.moves.powerSide.velocity || !me.grounded;

  // 7. Combat Decisions!
  // Punish shielding opponent with GRAB!
  if (foe.state === 'shield' && absX < 75 && Math.abs(dy) < 42 && me.grounded) {
    if (Math.random() < cfg.grabChance) {
      input.grab = true;
      mem.throwDir = Math.random() < 0.5 ? 'up' : 'down';
      mem.decisionTimer = 18;
      return input;
    }
    // Or Shield-Breaker / Slam to shatter their shield
    if (
      (me.def.moves.powerDown.isSlam ||
        me.def.moves.powerNeutral.shieldDamage >= 45) &&
      Math.random() < 0.35
    ) {
      if (me.def.moves.powerNeutral.shieldDamage >= 45) {
        input.power = true;
      } else {
        input.down = true;
        input.power = true;
      }
      mem.decisionTimer = 28;
      return input;
    }
  }

  // Close range attacks
  if (dist < 92 && Math.random() < cfg.attackFreq) {
    mem.decisionTimer = Math.round(14 + (1 - cfg.reactRate) * 18);

    // Airborne meteor spike if above opponent!
    if (!me.grounded && dy > 28 && absX < 55) {
      input.down = true;
      input.normal = true;
      return input;
    }
    // Up attack if opponent is directly above
    if (dy < -36 && absX < 65) {
      input.up = true;
      input.normal = true;
      return input;
    }
    // Mix of Grab, Neutral Normal, Side Normal, Down Normal, Power Side/Down
    const r = Math.random();
    if (me.grounded && r < 0.16 * cfg.grabChance + 0.06) {
      input.grab = true;
      mem.throwDir = foe.damage > 80 ? (dirToFoe > 0 ? 'right' : 'left') : 'up';
      return input;
    }
    if (
      (foe.state === 'shieldbreak' || foe.state === 'stunned') &&
      me.grounded
    ) {
      // Punish stun or shield break with a charged Side Kraftslag!
      input[dirToFoe > 0 ? 'right' : 'left'] = true;
      input.smash = true;
      mem.smashHoldTimer = foe.state === 'stunned' ? 16 : 32;
      mem.decisionTimer = 24;
      return input;
    }
    if (
      ((me.def.moves.powerNeutral.stunFrames && foe.state !== 'stunned') ||
        (me.def.moves.powerNeutral.healOnHit && me.damage >= 30)) &&
      me.facing === dirToFoe &&
      r < 0.25
    ) {
      input.left = false;
      input.right = false;
      input.power = true;
      return input;
    }
    if (foe.damage > 70 && me.grounded && r < 0.52) {
      // Kill move! Charged Smash Attack or Side-Power!
      input[dirToFoe > 0 ? 'right' : 'left'] = true;
      if (!canDash || Math.random() < 0.65) {
        input.smash = true;
        mem.smashHoldTimer = Math.floor(8 + Math.random() * 14);
      } else {
        input.power = true;
      }
      return input;
    }
    if (r < 0.55) {
      input.left = false;
      input.right = false;
      input.normal = true;
      return input;
    }
    if (r < 0.78) {
      input[dirToFoe > 0 ? 'right' : 'left'] = true;
      input.normal = true;
      return input;
    }
    if (r < 0.9) {
      input.down = true;
      input.normal = true;
      return input;
    }
    // Chain Dancing Blade when mid-combo
    if (me.danceStep > 0 && me.danceWindow > 4 && Math.random() < 0.75) {
      input[dirToFoe > 0 ? 'right' : 'left'] = true;
      if (Math.random() < 0.3) input.up = true;
      else if (Math.random() < 0.35) input.down = true;
      input.power = true;
      return input;
    }

    // Power Slam or Side-Power
    input[dirToFoe > 0 ? 'right' : 'left'] = true;
    if (me.def.moves.powerDown.isSlam) {
      input.down = true;
      input.power = true;
    } else if (canDash) {
      input.power = true;
    } else {
      input.normal = true;
    }
    return input;
  }

  // Mid/Long range: projectile zoning or burst Side-Power!
  if (
    absX >= 150 &&
    absX < 460 &&
    Math.abs(dy) < 90 &&
    me.grounded &&
    Math.random() < 0.06 * cfg.reactRate
  ) {
    mem.decisionTimer = 26;
    if (canDash && absX < 250 && Math.random() < 0.45) {
      input[dirToFoe > 0 ? 'right' : 'left'] = true;
      input.power = true; // Force Push / Bedpres Rush!
    } else if (
      me.def.moves.powerNeutral.projectile ||
      (me.def.moves.powerNeutral.selfHeal && me.damage >= 35) ||
      (me.def.moves.powerNeutral.selfOverclockFrames && me.overclockFrames <= 0)
    ) {
      // Face target then use ranged Neutral Power or self-buff/heal!
      if (me.facing !== dirToFoe) {
        input[dirToFoe > 0 ? 'right' : 'left'] = true;
      } else {
        input.left = false;
        input.right = false;
        input.power = true;
      }
    }
    return input;
  }

  mem.decisionTimer = Math.round(6 + (1 - cfg.reactRate) * 10);
  return input;
};
