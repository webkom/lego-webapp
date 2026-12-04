import type { FighterStats } from './roster';

export const INTRO_MS = 1200;
export const WINDUP_MS = 260;
export const APPROACH_MS = 1200;
const PAUSE_MS = 1000;

const FORM_SPREAD = 0.15;
const RAMP_FROM_MS = 20_000;
const RAMP_EVERY_MS = 5_000;
const ABILITY_FROM_MS = 3000;
const ABILITY_SPREAD_MS = 3000;
const RETRY_MS = 500;

const PIZZA_REGEN = 0.006;
const FEAST_EVERY = 3;
const FEAST_COST = 0.03;
const FEAST_DAMAGE = 0.04;
const FEAST_HEAL = 0.3;
const PIZZA_BELOW = 0.5;
const PIZZA_HEAL = 0.35;
const PIZZA_TICKS = 5;
const VETERAN_SLOW = 0.7;
const VETERAN_CRIT = 0.6;
const VETERAN_GROWTH = 0.03;
const VETERAN_CAP = 0.36;
const BACKUP_MS = 4000;
const BACKUP_LOST = 0.15;
const FREDAG_CAP = 0.7;
const HOTFIX_MS = 6000;
const HOTFIX_STEAL = 0.25;
const SISTE_ORD_MISSING = 0.02;
const VEDTAK_MISSING = 0.18;
const VEDTAK_BELOW = 0.3;
const VEDTAK_SPREAD = 0.05;
const VEDTAK_BASE_MIN = 10;
const VEDTAK_BASE_MAX = 30;
const VEDTAK_BASE_FROM = 240;
const VEDTAK_BASE_TO = 310;
const BLITS_STUN_MS = 3000;
const BOLT_SHOTS = 3;
const BOLT_SPEED = 2;
const BOLT_CRIT = 1.45;
const BOLT_CRIT_CHANCE = 0.5;
const BOLT_DOUBLE_CRIT = 1.7;
const BOLT_TRUE = 0.5;
const CONTEMPT_BELOW = 0.5;
const CONTEMPT_MAX_HP = 0.06;
const CONTEMPT_EVERY_MS = 10_000;
const PENSUM_EVERY = 3;
const PENSUM_MAX_HP = 0.03;
const LYNKURS_MS = 4000;
const LYNKURS_BOOKS = 2;
const LYNKURS_DAMAGE = 0.4;
const STRYK_PEN = 0.7;
const RODPENN_DAMAGE = 40;
const RODPENN_MISSING = 0.25;
const HEADSHOT_EVERY = 4;
const HEADSHOT_DAMAGE = 1.2;
const HEADSHOT_PEN = 0.5;
const SHOTS_MS = 3500;
const TEMPO_MS = 7000;
const TEMPO_STEP = 0.07;
const TEMPO_MAX = 4;
const TEMPO_TRUE = 4;
const SHOTS_MISS = 0.4;
const SHOTS_ARMOR = 0.7;
const SHRED_PER_HIT = 0.05;
const SHRED_MAX = 6;
const HAGLE_SHOTS = 5;
const HAGLE_DAMAGE = 9;
const HAGLE_CHANCE = 0.6;
const HAGLE_CRIT = 0.8;
const HAGLE_CRIT_DAMAGE = 1.75;
const BURN_MAX_HP = 0.01;
const SUFFERING_STEP = 0.015;
const SUFFERING_EVERY_MS = 3000;
const SUFFERING_STACKS = 4;
const SUFFERING_VAMP = 0.04;
const SUFFERING_VAMP_MS = 14_000;
const BURN_TICKS = 3;
const ANTI_HEAL_MS = 3000;
const ANTI_HEAL_CUT = 0.5;
const KAKAO_BLIND_MS = 3000;
const KAKAO_DAMAGE = 20;
const KAKAO_TICKS = 6;
const KAKAO_EVERY_MS = 500;
const RENTE_SHARE = 0.2;
const GREY_SHARE = 0.14;
const GREY_CAP = 0.24;
const RENTE_CAP = 0.2;
const DRAIN_MAX_HP = 0.015;
const DRAIN_TICKS = 5;

export type Blow = {
  atMs: number;
  attacker: number;
  target: number;
  physical: number;
  magic: number;
  true: number;
  crit: boolean;
  hp: number;
  shield: number;
  grey: number;
  heal?: number;
  miss?: boolean;
  cancelled?: boolean;
  book?: boolean;
  stunMs?: number;
  special?: string;
  passive?: string;
  tick?: string;
  durationMs?: number;
  pauseMs?: number;
  pellets?: number;
  count?: number;
};

type Draft = Partial<Blow> & { attacker: number; target: number };

type Dot = {
  kind: string;
  at: number;
  every: number;
  left: number;
  amount: number;
};

type FightEvent = {
  at: number;
  actor: number;
  kind: 'none' | 'swing' | 'ability' | 'tick';
  dot?: Dot;
};

type Side = {
  stats: FighterStats;
  manual: boolean;
  hp: number;
  shield: number;
  bank: number;
  grey: number;
  ready: number;
  next: number;
  ability: number;
  stun: number;
  blind: number;
  drunk: number;
  hotfix: number;
  lynkurs: number;
  antiHeal: number;
  tempoUntil: number;
  contempt: number;
  hits: number;
  shred: number;
  bolts: number;
  tempo: number;
  vamp: number;
  vedtakAt: number;
  form: number;
  dots: Dot[];
};

const TIMERS = [
  'ready',
  'next',
  'ability',
  'stun',
  'blind',
  'drunk',
  'hotfix',
  'lynkurs',
  'antiHeal',
  'tempoUntil',
  'contempt',
] as const;

type FightStatus = {
  attackCharge: number;
  abilityCharge: number;
  abilityOpen: boolean;
};

const clamp01 = (f: number) => Math.min(Math.max(f, 0), 1);

export type Fight = ReturnType<typeof createFight>;

export const createFight = (
  stats: [FighterStats, FighterStats],
  manual: [boolean, boolean],
  rng: () => number = Math.random,
) => {
  const script: Blow[] = [];
  const history = [{ at: 0, hp: [stats[0].maxHp, stats[1].maxHp] }];
  let backupFrom = 0;
  let at = 0;
  let winner: number | undefined;

  const sides = stats.map((s, i): Side => {
    const foe = stats[1 - i];
    const walksUp = !s.ranged && foe.ranged && s.passive !== 'paparazzi';
    const ready =
      INTRO_MS +
      (manual[i] ? 0 : (rng() * 1000) / s.attackSpeed) +
      (walksUp ? APPROACH_MS : 0);
    return {
      stats: s,
      manual: manual[i],
      hp: s.maxHp,
      shield: 0,
      bank: 0,
      grey: 0,
      ready,
      next: manual[i] ? Infinity : ready,
      ability:
        INTRO_MS +
        ABILITY_FROM_MS +
        (manual[i] ? 0 : rng() * ABILITY_SPREAD_MS),
      stun: 0,
      blind: 0,
      drunk: 0,
      hotfix: 0,
      lynkurs: 0,
      antiHeal: 0,
      tempoUntil: 0,
      contempt: 0,
      hits: 0,
      shred: 0,
      bolts: 0,
      tempo: 0,
      vamp: 0,
      form: 1 - FORM_SPREAD + 2 * FORM_SPREAD * rng(),
      vedtakAt: VEDTAK_BELOW - VEDTAK_SPREAD + 2 * VEDTAK_SPREAD * rng(),
      dots:
        s.passive === 'pizza'
          ? [
              {
                kind: 'regen',
                at: INTRO_MS + 1000,
                every: 1000,
                left: Infinity,
                amount: PIZZA_REGEN * s.maxHp,
              },
            ]
          : [],
    };
  });

  const missing = (side: Side) => side.stats.maxHp - Math.max(side.hp, 0);

  const emit = (draft: Draft) => {
    const target = sides[draft.target];
    script.push({
      atMs: Math.floor(at),
      physical: 0,
      magic: 0,
      true: 0,
      crit: false,
      ...draft,
      hp: Math.max(Math.ceil(target.hp), 0),
      shield: Math.round(target.shield + target.bank),
      grey: Math.round(target.grey),
    });
  };

  const ramp = () => 1 + Math.max(at - RAMP_FROM_MS, 0) / RAMP_EVERY_MS;

  const interval = (i: number) => {
    const side = sides[i];
    let speed = side.stats.attackSpeed;
    if (side.stats.passive === 'fredagsdeploy') {
      speed *= 1 + Math.min(missing(side) / side.stats.maxHp, FREDAG_CAP);
    }
    if (sides[1 - i].stats.passive === 'veteran') speed *= VETERAN_SLOW;
    if (side.bolts > 0) speed *= BOLT_SPEED;
    if (at < side.tempoUntil) speed *= 1 + TEMPO_STEP * side.tempo;
    return 1000 / speed;
  };

  const rearm = (i: number, when: number) => {
    sides[i].ready = when;
    sides[i].next = sides[i].manual ? Infinity : when;
  };

  const critBonus = (dst: Side, mult: number) =>
    dst.stats.passive === 'veteran' ? 1 + (mult - 1) * VETERAN_CRIT : mult;

  const rollCrit = (src: Side, dst: Side) =>
    rng() < src.stats.crit ? critBonus(dst, src.stats.critDamage) : 1;

  const immune = (side: Side) => at < side.hotfix;

  const healable = (side: Side, amount: number) =>
    Math.min(
      at < side.antiHeal ? amount * (1 - ANTI_HEAL_CUT) : amount,
      missing(side),
    );

  const deal = (
    src: Side,
    dst: Side,
    physical: number,
    magic: number,
    trueDamage: number,
    armorPen = 0,
  ) => {
    let armor = dst.stats.armor;
    let resist = dst.stats.resist;
    if (dst.stats.passive === 'veteran') {
      const grow =
        1 +
        Math.min(
          (Math.max(at - INTRO_MS, 0) / 1000) * VETERAN_GROWTH,
          VETERAN_CAP,
        );
      armor *= grow;
      resist *= grow;
    }
    armor *= (1 - SHRED_PER_HIT * dst.shred) * (1 - armorPen);
    if (at < dst.drunk) {
      armor *= SHOTS_ARMOR;
      resist *= SHOTS_ARMOR;
    }
    if (src.stats.passive === 'stryk') resist *= 1 - STRYK_PEN;
    let boost = src.form;
    let vamp = 0;
    if (src.stats.passive === 'rykende') {
      const stacks = Math.min(
        Math.floor(Math.max(at - INTRO_MS, 0) / SUFFERING_EVERY_MS),
        SUFFERING_STACKS,
      );
      boost *= 1 + SUFFERING_STEP * stacks;
      if (at - INTRO_MS >= SUFFERING_VAMP_MS) vamp = SUFFERING_VAMP;
    }
    const dealt = {
      physical: (physical * boost * 100) / (100 + armor),
      magic: (magic * boost * 100) / (100 + resist),
      true: trueDamage * boost,
      total: 0,
    };
    dealt.total = dealt.physical + dealt.magic + dealt.true;
    src.vamp += vamp * dealt.total;
    const shielded = Math.min(dst.shield, dealt.total);
    dst.shield -= shielded;
    const banked = Math.min(dst.bank, dealt.total - shielded);
    dst.bank -= banked;
    const taken = dealt.total - shielded - banked;
    dst.hp -= taken;
    if (dst.stats.passive === 'rente') dst.grey += taken * GREY_SHARE;
    return dealt;
  };

  const heal = (i: number, amount: number, draft: Partial<Blow>) => {
    const gained = healable(sides[i], amount);
    if (gained <= 0) return;
    sides[i].hp += gained;
    emit({ ...draft, attacker: i, target: i, heal: Math.round(gained) });
  };

  const stun = (i: number, ms: number) => {
    const side = sides[i];
    if (immune(side)) return 0;
    if (side.next - at <= WINDUP_MS) {
      emit({ attacker: i, target: 1 - i, cancelled: true });
      rearm(i, at + ms + interval(i));
    } else {
      side.ready = Math.max(side.ready, at + ms);
      side.next = Math.max(side.next, at + ms);
    }
    side.stun = at + ms;
    side.ability = Math.max(side.ability, at + ms);
    return ms;
  };

  const afterHit = (actor: number, dealt: number) => {
    const own = sides[actor];
    const foe = sides[1 - actor];
    if (own.stats.passive === 'riggekassa') {
      foe.shred = Math.min(foe.shred + 1, SHRED_MAX);
    }
    if (own.stats.passive === 'rykende' && !immune(foe)) {
      foe.antiHeal = at + ANTI_HEAL_MS;
      let burn = own.dots.find((dot) => dot.kind === 'burn');
      if (!burn) {
        burn = { kind: 'burn', at: 0, every: 1000, left: 0, amount: 0 };
        own.dots.push(burn);
      }
      burn.at = at + 1000;
      burn.left = BURN_TICKS;
      burn.amount = (BURN_MAX_HP * foe.stats.maxHp) / BURN_TICKS;
    }
    if (own.stats.passive === 'rente') {
      const gained =
        Math.min(
          own.shield + dealt * RENTE_SHARE,
          own.stats.maxHp * RENTE_CAP,
        ) - own.shield;
      if (gained > 0) {
        own.shield += gained;
        emit({ attacker: actor, target: actor, passive: 'rente' });
      }
    }
    if (at < own.hotfix) {
      heal(actor, dealt * HOTFIX_STEAL, { passive: 'lifesteal' });
    }
  };

  const strike = (
    actor: number,
    draft: Partial<Blow>,
    scale: number,
    trueShare = 0,
    armorPen = 0,
  ) => {
    const own = sides[actor];
    const foe = sides[1 - actor];
    const blow: Draft = { ...draft, attacker: actor, target: 1 - actor };
    const raw = (own.stats.physical + own.stats.magic) * scale;
    let trueDamage = raw * trueShare;
    if (own.stats.passive === 'sisteord') {
      trueDamage += SISTE_ORD_MISSING * missing(foe);
    }
    if (!blow.book && at < own.tempoUntil && own.tempo === TEMPO_MAX) {
      trueDamage += TEMPO_TRUE;
    }
    let feast = false;
    if (own.stats.passive2 === 'tredjestykke') {
      own.hits++;
      blow.count = own.hits;
      if (own.hits % FEAST_EVERY === 0) {
        feast = true;
        trueDamage += FEAST_DAMAGE * own.hp;
        const cost = FEAST_COST * own.hp;
        own.hp -= cost;
        emit({
          attacker: actor,
          target: actor,
          true: Math.round(cost),
          passive: 'tredjestykke',
        });
        blow.passive = 'tredjestykke';
      }
    }
    if (own.stats.passive === 'pensum') {
      own.hits++;
      blow.count = own.hits;
      if (own.hits % PENSUM_EVERY === 0) {
        trueDamage += PENSUM_MAX_HP * foe.stats.maxHp;
        blow.passive = 'pensum';
      }
    }
    const dealt = deal(
      own,
      foe,
      own.stats.physical * scale * (1 - trueShare),
      own.stats.magic * scale * (1 - trueShare),
      trueDamage,
      armorPen,
    );
    emit({
      ...blow,
      physical: Math.round(dealt.physical),
      magic: Math.round(dealt.magic),
      true: Math.round(dealt.true),
    });
    if (feast) {
      heal(actor, FEAST_HEAL * dealt.total, { passive: 'tredjestykke' });
    }
    return dealt.total;
  };

  const backupGain = (i: number) => {
    while (
      backupFrom + 1 < history.length &&
      history[backupFrom + 1].at <= at - BACKUP_MS
    ) {
      backupFrom++;
    }
    return history[backupFrom].hp[i] - sides[i].hp;
  };

  const abilityOpen = (actor: number) => {
    const own = sides[actor];
    const foe = sides[1 - actor];
    switch (own.stats.ability) {
      case 'pizzapause':
        return own.hp <= own.stats.maxHp * PIZZA_BELOW;
      case 'backup':
        return backupGain(actor) >= own.stats.maxHp * BACKUP_LOST;
      case 'vedtak':
        return foe.hp <= foe.stats.maxHp * own.vedtakAt;
      default:
        return true;
    }
  };

  const castAbility = (actor: number) => {
    const target = 1 - actor;
    const own = sides[actor];
    const foe = sides[target];
    const blow: Draft = {
      attacker: actor,
      target,
      special: own.stats.ability,
      pauseMs: PAUSE_MS,
    };
    switch (own.stats.ability) {
      case 'pizzapause':
        own.dots.push({
          kind: 'pizzapause',
          at: at + 1000,
          every: 1000,
          left: PIZZA_TICKS,
          amount: (PIZZA_HEAL * missing(own)) / PIZZA_TICKS,
        });
        blow.target = actor;
        blow.durationMs = PIZZA_TICKS * 1000;
        break;
      case 'backup': {
        const amount = healable(own, backupGain(actor));
        own.hp += amount;
        blow.target = actor;
        blow.heal = Math.round(amount);
        break;
      }
      case 'hotfix':
        own.hotfix = at + HOTFIX_MS;
        own.blind = Math.min(own.blind, at);
        own.drunk = Math.min(own.drunk, at);
        own.antiHeal = Math.min(own.antiHeal, at);
        foe.dots = foe.dots.filter((dot) => dot.kind !== 'burn');
        blow.target = actor;
        blow.durationMs = HOTFIX_MS;
        break;
      case 'vedtak': {
        const size =
          (foe.stats.maxHp - VEDTAK_BASE_FROM) /
          (VEDTAK_BASE_TO - VEDTAK_BASE_FROM);
        const base =
          VEDTAK_BASE_MIN +
          (VEDTAK_BASE_MAX - VEDTAK_BASE_MIN) * Math.min(Math.max(size, 0), 1);
        const mult = rollCrit(own, foe);
        const dealt = deal(
          own,
          foe,
          0,
          0,
          (base + VEDTAK_MISSING * missing(foe)) * mult,
        );
        blow.true = Math.round(dealt.true);
        blow.crit = mult > 1;
        break;
      }
      case 'blits':
        blow.stunMs = stun(target, BLITS_STUN_MS);
        own.bolts = BOLT_SHOTS;
        own.ready = Math.min(own.ready, at + interval(actor));
        own.next = Math.min(own.next, own.ready);
        break;
      case 'lynkurs':
        own.lynkurs = at + LYNKURS_MS;
        blow.target = actor;
        blow.durationMs = LYNKURS_MS;
        break;
      case 'rodpenn': {
        const mult = rollCrit(own, foe);
        const dealt = deal(
          own,
          foe,
          0,
          (RODPENN_DAMAGE * ramp() + RODPENN_MISSING * missing(foe)) * mult,
          0,
        );
        blow.magic = Math.round(dealt.magic);
        blow.crit = mult > 1;
        break;
      }
      case 'shots':
        own.tempo = 0;
        own.tempoUntil = at + TEMPO_MS;
        if (!immune(foe)) {
          foe.drunk = at + SHOTS_MS;
          blow.durationMs = SHOTS_MS;
        }
        break;
      case 'hagle': {
        let physical = 0;
        blow.pellets = 0;
        for (let i = 0; i < HAGLE_SHOTS; i++) {
          if (rng() >= HAGLE_CHANCE) continue;
          const crit = rng() < HAGLE_CRIT;
          physical +=
            HAGLE_DAMAGE *
            ramp() *
            (crit ? critBonus(foe, HAGLE_CRIT_DAMAGE) : 1);
          blow.pellets++;
          blow.crit ||= crit;
        }
        blow.physical = Math.round(deal(own, foe, physical, 0, 0).physical);
        break;
      }
      case 'kakao':
        if (!immune(foe)) {
          foe.blind = at + KAKAO_BLIND_MS;
          blow.durationMs = KAKAO_BLIND_MS;
        }
        own.dots.push({
          kind: 'kakao',
          at: at + KAKAO_EVERY_MS,
          every: KAKAO_EVERY_MS,
          left: KAKAO_TICKS,
          amount: KAKAO_DAMAGE / KAKAO_TICKS,
        });
        break;
      case 'overforing':
        own.dots.push({
          kind: 'overforing',
          at: at + 1000,
          every: 1000,
          left: DRAIN_TICKS,
          amount: DRAIN_MAX_HP * foe.stats.maxHp,
        });
        blow.durationMs = DRAIN_TICKS * 1000;
        if (own.grey > 0) {
          own.bank = Math.min(own.bank + own.grey, own.stats.maxHp * GREY_CAP);
          own.grey = 0;
          emit({ attacker: actor, target: actor, passive: 'rente' });
        }
        break;
    }
    own.ability =
      own.stats.ability === 'vedtak' ? Infinity : at + own.stats.cooldownMs;
    emit(blow);
    for (const side of sides) {
      for (const timer of TIMERS) {
        if (side[timer] > at) side[timer] += PAUSE_MS;
      }
      for (const dot of side.dots) {
        if (dot.at > at) dot.at += PAUSE_MS;
      }
    }
  };

  const tick = (actor: number, dot: Dot) => {
    const own = sides[actor];
    const foe = sides[1 - actor];
    dot.left--;
    dot.at += dot.every;
    if (dot.left === 0) own.dots = own.dots.filter((other) => other !== dot);
    if (dot.kind === 'regen' || dot.kind === 'pizzapause') {
      heal(actor, dot.amount, { tick: dot.kind });
      return;
    }
    const mult = rollCrit(own, foe);
    const dealt = deal(own, foe, 0, dot.amount * mult, 0);
    emit({
      attacker: actor,
      target: 1 - actor,
      magic: Math.round(dealt.magic),
      crit: mult > 1,
      tick: dot.kind,
    });
    if (dot.kind === 'overforing') {
      heal(actor, dealt.magic, { tick: 'overforing' });
    }
  };

  const swing = (actor: number) => {
    const own = sides[actor];
    const foe = sides[1 - actor];
    const bolt = own.bolts > 0;
    if (bolt) own.bolts--;
    if (at < own.tempoUntil) own.tempo = Math.min(own.tempo + 1, TEMPO_MAX);
    rearm(actor, at + interval(actor));
    if (at < own.blind || (at < own.drunk && rng() < SHOTS_MISS)) {
      emit({ attacker: actor, target: 1 - actor, miss: true });
      return;
    }
    const blow: Partial<Blow> = {};
    let scale = ramp();
    let crit = rng() < (bolt ? BOLT_CRIT_CHANCE : own.stats.crit);
    let base = own.stats.critDamage;
    let armorPen = 0;
    let trueShare = 0;
    if (own.stats.passive === 'hodeskudd') {
      own.hits++;
      blow.count = own.hits;
      if (own.hits % HEADSHOT_EVERY === 0) {
        blow.passive = 'hodeskudd';
        scale *= HEADSHOT_DAMAGE;
        armorPen = HEADSHOT_PEN;
        crit = true;
      }
    }
    if (bolt) {
      blow.passive = 'bolt';
      base = crit ? BOLT_DOUBLE_CRIT : BOLT_CRIT;
      if (crit && foe.stats.passive !== 'veteran') trueShare = BOLT_TRUE;
      crit = true;
    }
    if (own.stats.passive === 'riggekassa') blow.passive = 'riggekassa';
    blow.crit = crit;
    let dealt = strike(
      actor,
      blow,
      scale * (crit ? critBonus(foe, base) : 1),
      trueShare,
      armorPen,
    );
    if (at < own.lynkurs) {
      for (let i = 0; i < LYNKURS_BOOKS; i++) {
        const mult = rollCrit(own, foe);
        dealt += strike(
          actor,
          { book: true, crit: mult > 1 },
          ramp() * LYNKURS_DAMAGE * mult,
        );
      }
    }
    if (
      own.stats.passive === 'paparazzi' &&
      foe.hp > 0 &&
      foe.hp < foe.stats.maxHp * CONTEMPT_BELOW &&
      at >= own.contempt
    ) {
      own.contempt = at + CONTEMPT_EVERY_MS;
      const extra = deal(own, foe, CONTEMPT_MAX_HP * foe.stats.maxHp, 0, 0);
      emit({
        attacker: actor,
        target: 1 - actor,
        physical: Math.round(extra.physical),
        tick: 'paparazzi',
      });
      dealt += extra.physical;
    }
    afterHit(actor, dealt);
  };

  const settle = (actor: number) => {
    if (sides[1 - actor].hp <= 0) {
      winner = actor;
      return;
    }
    sides.forEach((side, i) => {
      if (side.vamp > 0) heal(i, side.vamp, { passive: 'lifesteal' });
      side.vamp = 0;
    });
    history.push({ at, hp: [sides[0].hp, sides[1].hp] });
  };

  const nextEvent = () => {
    let event: FightEvent = { at: Infinity, actor: 0, kind: 'none' };
    sides.forEach((side, actor) => {
      if (side.next < event.at) {
        event = { at: side.next, actor, kind: 'swing' };
      }
      if (!side.manual && side.ability < event.at) {
        event = { at: side.ability, actor, kind: 'ability' };
      }
      for (const dot of side.dots) {
        if (dot.at < event.at) event = { at: dot.at, actor, kind: 'tick', dot };
      }
    });
    return event;
  };

  const advance = (to: number) => {
    while (winner === undefined) {
      const event = nextEvent();
      if (event.at > to) {
        at = Math.max(at, to);
        return;
      }
      at = event.at;
      if (event.dot) tick(event.actor, event.dot);
      if (event.kind === 'swing') swing(event.actor);
      if (event.kind === 'ability') {
        if (!abilityOpen(event.actor)) {
          sides[event.actor].ability = at + RETRY_MS;
          continue;
        }
        castAbility(event.actor);
      }
      settle(event.actor);
    }
  };

  const attackCharge = (i: number) => {
    const side = sides[i];
    if (side.next !== Infinity) return 0;
    const left = side.ready - WINDUP_MS - at;
    return clamp01(1 - left / Math.max(interval(i) - WINDUP_MS, 1));
  };

  const attack = (i: number) => {
    const side = sides[i];
    if (winner !== undefined || attackCharge(i) < 1) return false;
    side.next = at + WINDUP_MS;
    return true;
  };

  const cast = (i: number) => {
    if (winner !== undefined || at < sides[i].ability || !abilityOpen(i)) {
      return false;
    }
    castAbility(i);
    settle(i);
    return true;
  };

  const status = (i: number): FightStatus => ({
    attackCharge: attackCharge(i),
    abilityCharge: clamp01(
      1 - (sides[i].ability - at) / sides[i].stats.cooldownMs,
    ),
    abilityOpen: abilityOpen(i),
  });

  return {
    stats,
    script,
    advance,
    attack,
    cast,
    status,
    swingAt: (i: number) => sides[i].next,
    winner: () => winner,
  };
};
