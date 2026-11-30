// ai.js — CPU opponent. Three visible difficulty tiers:
//   EASY   walks in and pokes with light attacks, never blocks, never throws.
//   NORMAL mixes light/heavy, blocks sometimes, uses specials, throws rarely.
//   HARD   blocks incoming attacks, punishes whiffs, throws a blocking foe,
//          anti-airs jump-ins, and spends a full meter on a super in range.
// The AI thinks every `thinkEvery` frames and holds its decision until then,
// so its behaviour is readable rather than frame-perfect.

export const DIFFICULTY = {
  EASY:   { thinkEvery: 26, aggression: 0.45, blockChance: 0.0,  throwChance: 0.0,  punishChance: 0.0,  antiAirChance: 0.0,  superChance: 0.2,  jumpChance: 0.05 },
  NORMAL: { thinkEvery: 16, aggression: 0.65, blockChance: 0.35, throwChance: 0.35, punishChance: 0.35, antiAirChance: 0.45, superChance: 0.55, jumpChance: 0.12 },
  HARD:   { thinkEvery: 9,  aggression: 0.8,  blockChance: 0.7,  throwChance: 0.85, punishChance: 0.8,  antiAirChance: 0.85, superChance: 0.95, jumpChance: 0.2 },
};

export function createAi(level, rng) {
  const cfg = DIFFICULTY[level] || DIFFICULTY.NORMAL;
  return { level, cfg, rng: rng || Math.random, plan: null, planT: 0, hold: {} };
}

// Decide the next held input. Called once per frame; it only re-plans when
// its think timer expires, otherwise it keeps holding the last plan.
export function aiInput(ai, m, me) {
  const foe = m.fighters[1 - me.slot];
  const cfg = ai.cfg;
  const rng = ai.rng;
  const dx = foe.x - me.x;
  const adx = Math.abs(dx);
  const dir = dx >= 0 ? 1 : -1; // direction toward the foe
  const toward = dir === 1 ? 'right' : 'left';

  if (ai.planT > 0) {
    ai.planT -= 1;
    return ai.hold;
  }

  const hold = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, super: false, throw: false };

  // Only act while the fight is live and we are free to move.
  const free = m.phase === 'fight' && (me.state === 'idle' || me.state === 'walk' || me.state === 'block' || me.state === 'jump');
  if (!free) { ai.plan = null; ai.planT = 2; ai.hold = hold; return hold; }

  const foeAttacking = foe.state === 'attack' && foe.t <= (foe.atk ? foe.atk.startup + foe.atk.active : 0);
  const foeRecovering = foe.state === 'attack' && foe.atk && foe.t > foe.atk.startup + foe.atk.active;
  const foeBlocking = foe.state === 'block' || foe.state === 'blockstun';

  // 1. Anti-air: foe jumping in close.
  if (foe.y > 30 && adx < 130 && rng() < cfg.antiAirChance) {
    hold.heavy = true; // heavy has the longest reach and beats a jump-in
    ai.planT = cfg.thinkEvery; ai.hold = hold; return hold;
  }
  // 2. Block an incoming attack (HARD reads the startup, NORMAL sometimes).
  if (foeAttacking && adx < 150 && rng() < cfg.blockChance) {
    hold.block = true;
    ai.planT = Math.max(4, cfg.thinkEvery - 4); ai.hold = hold; return hold;
  }
  // 3. Punish a whiffed attack.
  if (foeRecovering && adx < 110 && rng() < cfg.punishChance) {
    hold.heavy = true;
    ai.planT = cfg.thinkEvery; ai.hold = hold; return hold;
  }
  // 4. Throw a foe who is turtling in block: close the distance first, then
  // grab. Throws beat blocks, so a turtling foe must be punished this way.
  if (foeBlocking) {
    if (adx <= 82) {
      if (rng() < cfg.throwChance) {
        hold.throw = true;
        ai.planT = cfg.thinkEvery; ai.hold = hold; return hold;
      }
    } else {
      hold[toward] = true; // walk in to throw range instead of chipping
      ai.planT = cfg.thinkEvery; ai.hold = hold; return hold;
    }
  }
  // 5. Spend a full meter on a super when in range.
  if (me.meter >= 100 && adx < 200 && rng() < cfg.superChance) {
    hold.super = true;
    ai.planT = cfg.thinkEvery; ai.hold = hold; return hold;
  }
  // 6. In range: attack. Light up close, heavy at mid range, special to zone.
  const lightRange = me.def.light.range + 40;
  const heavyRange = me.def.heavy.range + 40;
  if (adx <= lightRange) {
    if (rng() < cfg.aggression) {
      const r = rng();
      if (r < 0.55) hold.light = true;
      else if (r < 0.85) hold.heavy = true;
      else hold.special = true;
    }
    ai.planT = cfg.thinkEvery; ai.hold = hold; return hold;
  }
  if (adx <= heavyRange) {
    if (rng() < cfg.aggression * 0.8) {
      hold[rng() < 0.6 ? 'heavy' : 'special'] = true;
    } else {
      hold[toward] = true;
    }
    ai.planT = cfg.thinkEvery; ai.hold = hold; return hold;
  }
  // 7. Out of range: walk in, sometimes jump in, sometimes zone with a
  // projectile special (KOBO / MIRA) from far away.
  if (rng() < cfg.jumpChance && adx > 220) {
    hold.jump = true; hold[toward] = true;
  } else if ((me.def.special.kind === 'projectile' || me.def.special.kind === 'fanburst') && adx > 260 && rng() < 0.4) {
    hold.special = true;
  } else {
    hold[toward] = true;
  }
  ai.planT = cfg.thinkEvery; ai.hold = hold; return hold;
}
