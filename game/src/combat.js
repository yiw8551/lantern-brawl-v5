// combat.js — the pure fight simulation: no DOM, no canvas, no audio.
// Runs at a fixed 60 Hz. Given the same seed and the same inputs it replays
// bit-identically, which is what the autotest and the screenshots rely on.

import { fighterById } from './fighters.js';

export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const GRAVITY = 0.9;
export const ROUND_TIME = 60; // seconds
export const THROW_RANGE = 82;
export const HITSTOP_LIGHT = 4;
export const HITSTOP_HEAVY = 8;
export const HITSTOP_SUPER = 14;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newFighter(def, x, facing, slot) {
  return {
    slot, def, x, y: 0, vx: 0, vy: 0, facing,
    hp: 100, meter: 0, rounds: 0,
    state: 'intro', t: 0, atk: null, atkKind: null, didHit: false,
    blocking: false, combo: 0, comboT: 0, lastHitT: -999,
    airAtk: false, throwVictim: null, downT: 0,
  };
}

export function createMatch(p1Id, p2Id, rng) {
  const m = {
    rng: rng || mulberry32(1),
    fighters: [newFighter(fighterById(p1Id), 420, 1, 0), newFighter(fighterById(p2Id), 860, -1, 1)],
    projectiles: [],
    events: [],
    phase: 'intro', // intro | fight | koslow | roundend | matchend
    phaseT: 0,
    round: 1,
    timer: ROUND_TIME * 60,
    hitstop: 0,
    winner: -1, // slot index, or -1
    roundWinner: -1,
    frames: 0,
    timeUp: false,
    announce: 'ROUND 1',
  };
  return m;
}

function startRound(m) {
  const [a, b] = m.fighters;
  for (const f of m.fighters) {
    f.hp = 100; f.meter = f.meter; // meter carries between rounds
    f.x = f.slot === 0 ? 420 : 860; f.y = 0; f.vx = 0; f.vy = 0;
    f.facing = f.slot === 0 ? 1 : -1;
    f.state = 'intro'; f.t = 0; f.atk = null; f.didHit = false;
    f.combo = 0; f.comboT = 0; f.blocking = false;
  }
  m.projectiles = [];
  m.phase = 'intro'; m.phaseT = 0;
  m.timer = ROUND_TIME * 60;
  m.roundWinner = -1; m.timeUp = false;
  m.announce = 'ROUND ' + m.round;
}

function other(m, f) { return m.fighters[1 - f.slot]; }

function inRange(att, def, move) {
  const dx = Math.abs(att.x - def.x);
  const reach = move.range + (def.def.bulk * 22);
  if (dx > reach) return false;
  // anti-air: a grounded attack can catch a jumper only if the move is long
  // or the jumper is low; a jumping attack always reaches a grounded foe.
  if (def.y > 0 && att.y === 0 && move.range < 100 && def.y > 46) return false;
  if (att.y > 0 && def.y > 0 && Math.abs(att.y - def.y) > 70) return false;
  return true;
}

function applyHit(m, att, def, move, opts) {
  const blocked = def.state === 'block' || (def.blocking && def.y === 0 && def.state !== 'hitstun');
  const dmg = opts && opts.dmg != null ? opts.dmg : move.dmg;
  const isSuper = opts && opts.isSuper;
  if (blocked) {
    const chip = Math.max(1, Math.round(dmg * 0.12));
    def.hp = Math.max(0, def.hp - chip);
    def.state = 'blockstun'; def.t = 0; def.blockstun = move.blockstun;
    def.vx = att.facing * 2.2;
    att.meter = Math.min(100, att.meter + 3);
    def.meter = Math.min(100, def.meter + 2);
    m.events.push({ type: 'block', x: def.x - def.facing * 26, y: 96, dmg: chip, heavy: dmg >= 10 });
    m.hitstop = Math.max(m.hitstop, 3);
  } else {
    def.hp = Math.max(0, def.hp - dmg);
    def.state = 'hitstun'; def.t = 0; def.hitstun = move.hitstun;
    def.vx = att.facing * move.push; def.vy = 0;
    if (opts && opts.launch) { def.vy = 9; def.y = Math.max(def.y, 1); }
    att.meter = Math.min(100, att.meter + 6);
    def.meter = Math.min(100, def.meter + 4);
    // combo: chained hits while the victim is still reeling
    if (m.frames - att.lastHitT <= 50) att.combo += 1; else att.combo = 1;
    att.comboT = 50; att.lastHitT = m.frames;
    m.events.push({
      type: 'hit', x: def.x - def.facing * 24, y: 96 + def.y, dmg,
      heavy: dmg >= 10, super: !!isSuper, combo: att.combo,
      launch: !!(opts && opts.launch), knockdown: !!(opts && opts.knockdown),
    });
    m.hitstop = Math.max(m.hitstop, isSuper ? HITSTOP_SUPER : dmg >= 10 ? HITSTOP_HEAVY : HITSTOP_LIGHT);
    if (opts && opts.knockdown) { def.state = 'thrown'; def.t = 0; def.vy = 7; def.y = Math.max(def.y, 1); }
  }
  if (def.hp <= 0) endRoundByKo(m, att.slot);
}

function endRoundByKo(m, winnerSlot) {
  if (m.phase !== 'fight') return;
  const loser = m.fighters[1 - winnerSlot];
  loser.hp = 0; loser.state = 'ko'; loser.t = 0; loser.vx = m.fighters[winnerSlot].facing * 3;
  m.phase = 'koslow'; m.phaseT = 0;
  m.roundWinner = winnerSlot; m.winner = winnerSlot;
  m.events.push({ type: 'ko', x: loser.x, y: 60, winner: winnerSlot });
}

function endRoundByTime(m) {
  if (m.phase !== 'fight') return;
  const [a, b] = m.fighters;
  m.timeUp = true;
  if (a.hp === b.hp) { // draw: replay the round, no point awarded
    m.roundWinner = -1;
  } else {
    m.roundWinner = a.hp > b.hp ? 0 : 1;
  }
  m.phase = 'roundend'; m.phaseT = 0;
  const w = m.roundWinner >= 0 ? m.fighters[m.roundWinner] : null;
  if (w) { w.state = 'win'; w.t = 0; }
  for (const f of m.fighters) if (f !== w && f.state !== 'ko') { f.state = 'idle'; f.t = 0; }
  m.events.push({ type: 'timeup', winner: m.roundWinner });
}

function startAttack(m, f, kind) {
  const def = f.def;
  let move = null;
  if (kind === 'light') move = def.light;
  else if (kind === 'heavy') move = def.heavy;
  else if (kind === 'special') move = def.special;
  else if (kind === 'super') {
    if (f.meter < 100) return false;
    move = def.super; f.meter = 0;
  }
  if (!move) return false;
  f.state = 'attack'; f.t = 0; f.atk = move; f.atkKind = kind; f.didHit = false;
  f.vx = 0;
  if (kind === 'super') m.events.push({ type: 'super', x: f.x, y: 80, name: move.name, slot: f.slot });
  return true;
}

function tryThrow(m, f) {
  const def = other(m, f);
  if (f.y > 0 || def.y > 0) return false;
  if (Math.abs(f.x - def.x) > THROW_RANGE) return false;
  if (def.state === 'thrown' || def.state === 'ko' || def.state === 'down') return false;
  f.state = 'throw'; f.t = 0; f.throwVictim = def;
  def.state = 'thrown'; def.t = 0; def.vy = 8.5; def.y = 1; def.vx = f.facing * 4;
  m.events.push({ type: 'throw', x: f.x + f.facing * 30, y: 90, slot: f.slot });
  return true;
}

function resolveThrowDamage(m, f) {
  const def = f.throwVictim;
  if (!def) return;
  def.hp = Math.max(0, def.hp - f.def.throwDmg);
  f.meter = Math.min(100, f.meter + 8);
  def.meter = Math.min(100, def.meter + 4);
  if (m.frames - f.lastHitT <= 50) f.combo += 1; else f.combo = 1;
  f.comboT = 50; f.lastHitT = m.frames;
  m.events.push({ type: 'hit', x: def.x, y: 110, dmg: f.def.throwDmg, heavy: true, combo: f.combo, throw: true });
  m.hitstop = Math.max(m.hitstop, HITSTOP_HEAVY);
  if (def.hp <= 0) endRoundByKo(m, f.slot);
  f.throwVictim = null;
}

function stepFighter(m, f, inp) {
  const foe = other(m, f);
  const grounded = f.y <= 0;
  if (f.comboT > 0) { f.comboT -= 1; if (f.comboT === 0) f.combo = 0; }

  switch (f.state) {
    case 'intro':
      f.t += 1;
      if (f.t >= 70) { f.state = 'idle'; f.t = 0; }
      break;
    case 'idle':
    case 'walk': {
      // facing
      f.facing = foe.x >= f.x ? 1 : -1;
      const wantBlock = !!inp.block || (!!inp.left && f.facing === 1) || (!!inp.right && f.facing === -1);
      if (grounded && wantBlock) { f.state = 'block'; f.t = 0; f.blocking = true; break; }
      f.blocking = false;
      let mv = 0;
      if (inp.left) mv -= 1;
      if (inp.right) mv += 1;
      if (mv !== 0) { f.state = 'walk'; f.x += mv * f.def.speed; }
      else f.state = 'idle';
      if (inp.jump && grounded) {
        f.vy = f.def.jump; f.y = 1; f.state = 'jump'; f.t = 0; f.airAtk = false;
        m.events.push({ type: 'jump', x: f.x, y: 0 });
      } else if (inp.light) startAttack(m, f, 'light');
      else if (inp.heavy) startAttack(m, f, 'heavy');
      else if (inp.special) startAttack(m, f, 'special');
      else if (inp.super) startAttack(m, f, 'super');
      else if (inp.throw) tryThrow(m, f);
      break;
    }
    case 'block': {
      f.t += 1;
      const wantBlock = !!inp.block || (!!inp.left && f.facing === 1) || (!!inp.right && f.facing === -1);
      if (!wantBlock || !grounded) { f.state = 'idle'; f.t = 0; f.blocking = false; }
      break;
    }
    case 'jump': {
      f.t += 1;
      let mv = 0;
      if (inp.left) mv -= 1;
      if (inp.right) mv += 1;
      f.x += mv * f.def.speed * 0.8;
      if (!f.airAtk && (inp.light || inp.heavy)) {
        f.airAtk = true;
        startAttack(m, f, inp.heavy ? 'heavy' : 'light');
        f.state = 'attack';
      }
      break;
    }
    case 'attack': {
      const mv = f.atk;
      f.t += 1;
      const kind = mv.kind;
      if (kind === 'dash' || kind === 'dashmulti') {
        if (f.t > mv.startup && f.t <= mv.startup + mv.active + 2) f.x += f.facing * mv.dashSpeed;
      }
      if (kind === 'uppercut' && f.t > mv.startup && f.t <= mv.startup + mv.active) {
        f.vy = Math.max(f.vy, 6); f.y += 4;
      }
      if (kind === 'spin' && f.t > mv.startup && f.t <= mv.startup + mv.active) {
        f.x += f.facing * 1.5;
      }
      // strike lands once, during the active window
      if (!f.didHit && f.t > mv.startup && f.t <= mv.startup + mv.active) {
        if (kind === 'projectile' || kind === 'bigball' || kind === 'fanburst') {
          if (f.t === mv.startup + 1) spawnProjectile(m, f, mv);
        } else if (inRange(f, foe, mv)) {
          f.didHit = true;
          const opts = { isSuper: f.atkKind === 'super', launch: !!mv.launch, knockdown: !!mv.knockdown };
          if (kind === 'dashmulti') opts.dmg = mv.dmg; // multi-hit handled as one big hit
          applyHit(m, f, foe, mv, opts);
        }
      }
      if (f.t >= mv.startup + mv.active + mv.recovery) {
        f.state = grounded ? 'idle' : 'jump'; f.t = 0; f.atk = null;
      }
      break;
    }
    case 'throw': {
      f.t += 1;
      if (f.t === 14) resolveThrowDamage(m, f);
      if (f.t >= 26) { f.state = 'idle'; f.t = 0; }
      break;
    }
    case 'thrown': {
      f.t += 1;
      if (f.y <= 0 && f.vy <= 0 && f.t > 10) { f.state = 'down'; f.t = 0; f.y = 0; f.vy = 0; }
      break;
    }
    case 'down': {
      f.t += 1;
      if (f.t >= 34) { f.state = 'idle'; f.t = 0; }
      break;
    }
    case 'hitstun': {
      f.t += 1;
      if (f.t >= (f.hitstun || 10)) { f.state = 'idle'; f.t = 0; }
      break;
    }
    case 'blockstun': {
      f.t += 1;
      if (f.t >= (f.blockstun || 8)) { f.state = 'block'; f.t = 0; f.blocking = true; }
      break;
    }
    case 'ko':
      f.t += 1;
      break;
    case 'win':
      f.t += 1;
      break;
    default:
      f.state = 'idle'; f.t = 0;
  }

  // physics
  if (f.y > 0 || f.vy > 0) {
    f.vy -= GRAVITY;
    f.y += f.vy;
    if (f.y <= 0) {
      f.y = 0; f.vy = 0;
      if (f.state === 'jump') { f.state = 'idle'; f.t = 0; m.events.push({ type: 'land', x: f.x, y: 0 }); }
      if (f.state === 'attack') { /* stays in attack until recovery ends */ }
    }
  }
  // friction / knockback decay
  if (f.state === 'hitstun' || f.state === 'blockstun' || f.state === 'thrown' || f.state === 'ko') {
    f.x += f.vx; f.vx *= 0.86;
    if (Math.abs(f.vx) < 0.2) f.vx = 0;
  } else if (f.state !== 'walk' && f.state !== 'attack') {
    f.vx *= 0.8; if (Math.abs(f.vx) < 0.2) f.vx = 0;
  }
  // stage bounds + no passing through each other
  f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
  const foe2 = other(m, f);
  if (f.y === 0 && foe2.y === 0 && Math.abs(f.x - foe2.x) < 44) {
    const push = (44 - Math.abs(f.x - foe2.x)) / 2;
    if (f.x < foe2.x) f.x -= push; else f.x += push;
    f.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, f.x));
  }
}

function spawnProjectile(m, f, mv) {
  const count = mv.projCount || 1;
  for (let i = 0; i < count; i++) {
    m.projectiles.push({
      x: f.x + f.facing * 44, y: 92 + i * (count > 1 ? -14 : 0) + (count > 1 ? (count - 1) * 7 : 0),
      vx: f.facing * mv.projSpeed, dmg: mv.dmg, size: mv.projSize,
      owner: f.slot, kind: mv.kind, life: 130, hit: false,
      vy: count > 1 ? (i - (count - 1) / 2) * 1.1 : 0,
    });
  }
  m.events.push({ type: 'projectile', x: f.x + f.facing * 44, y: 92, slot: f.slot, big: mv.kind === 'bigball' });
}

function stepProjectiles(m) {
  for (const p of m.projectiles) {
    p.x += p.vx; p.y += p.vy || 0; p.life -= 1;
    const foe = m.fighters[1 - p.owner];
    if (!p.hit && Math.abs(p.x - foe.x) < 30 + foe.def.bulk * 14 && Math.abs(p.y - (92 + foe.y)) < 64) {
      p.hit = true;
      const fake = { dmg: p.dmg, hitstun: 16, blockstun: 12, push: 4 };
      applyHit(m, m.fighters[p.owner], foe, fake, { isSuper: p.kind === 'bigball' });
    }
  }
  m.projectiles = m.projectiles.filter((p) => !p.hit && p.life > 0 && p.x > -40 && p.x < 1320);
}

export function stepMatch(m, in1, in2) {
  m.events = [];
  m.frames += 1;

  if (m.phase === 'intro') {
    m.phaseT += 1;
    for (const f of m.fighters) stepFighter(m, f, { left: false, right: false });
    if (m.phaseT === 1) m.announce = 'ROUND ' + m.round;
    if (m.phaseT === 70) { m.phase = 'fight'; m.phaseT = 0; m.announce = 'FIGHT!'; m.events.push({ type: 'fight' }); }
    return;
  }
  if (m.phase === 'koslow') {
    // slow motion: fighters step every 3rd frame, then round end
    m.phaseT += 1;
    if (m.phaseT % 3 === 0) {
      for (const f of m.fighters) stepFighter(m, f, { left: false, right: false });
    }
    if (m.phaseT >= 105) {
      m.phase = 'roundend'; m.phaseT = 0;
      const w = m.fighters[m.roundWinner];
      w.rounds += 1; w.state = 'win'; w.t = 0;
      m.announce = w.def.name + ' WINS THE ROUND';
    }
    return;
  }
  if (m.phase === 'roundend') {
    m.phaseT += 1;
    for (const f of m.fighters) stepFighter(m, f, { left: false, right: false });
    if (m.phaseT >= 130) {
      const [a, b] = m.fighters;
      if (a.rounds >= 2 || b.rounds >= 2) {
        m.phase = 'matchend'; m.phaseT = 0;
        m.winner = a.rounds >= 2 ? 0 : 1;
        m.announce = m.fighters[m.winner].def.name + ' WINS!';
        m.events.push({ type: 'matchend', winner: m.winner });
      } else {
        m.round += 1;
        startRound(m);
      }
    }
    return;
  }
  if (m.phase === 'matchend') {
    m.phaseT += 1;
    for (const f of m.fighters) stepFighter(m, f, { left: false, right: false });
    return;
  }

  // phase === 'fight'
  if (m.hitstop > 0) { m.hitstop -= 1; return; }
  m.timer -= 1;
  if (m.timer <= 0) { m.timer = 0; endRoundByTime(m); return; }

  stepFighter(m, m.fighters[0], in1 || {});
  stepFighter(m, m.fighters[1], in2 || {});
  stepProjectiles(m);
  // a KO declared mid-step leaves phase changed; that is fine.
}

export function resetMatch(m, p1Id, p2Id) {
  const fresh = createMatch(p1Id, p2Id, m.rng);
  Object.assign(m, fresh);
  m.round = 1;
  startRound(m);
}
