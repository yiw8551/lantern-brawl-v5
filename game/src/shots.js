// shots.js — staged, deterministic fight states for the four screenshots.
// Every shot is a real game state (real fighter states, real HP, real timer)
// frozen mid-action, so the screenshots are true renders of the game's own
// code. The caller freezes stepping after staging and clears match.events
// after the first draw so effects spawn exactly once.

import { createMatch, mulberry32 } from './combat.js';

function base(p1, p2, seed) {
  const m = createMatch(p1, p2, mulberry32(seed));
  m.phase = 'fight';
  m.phaseT = 100; // past the FIGHT! announcement window
  m.announce = '';
  const [a, b] = m.fighters;
  a.state = 'idle'; a.t = 0; b.state = 'idle'; b.t = 0;
  a.hpGhost = a.hp; b.hpGhost = b.hp;
  return m;
}

// 1-cover: KOBO's heavy lantern swing connects on BRAM at close range —
// big spark, shockwave ring, damage number, BRAM's bar visibly down.
export function shotCover() {
  const m = base('kobo', 'bram', 101);
  const [a, b] = m.fighters;
  m.round = 2; a.rounds = 1; b.rounds = 0;
  m.timer = 34 * 60;
  a.x = 530; b.x = 665; a.facing = 1; b.facing = -1;
  a.hp = 78; b.hp = 62; a.hpGhost = 84; b.hpGhost = 70;
  a.meter = 45; b.meter = 30;
  a.state = 'attack'; a.atk = a.def.heavy; a.atkKind = 'heavy'; a.t = a.def.heavy.startup + 1;
  b.state = 'hitstun'; b.t = 2; b.hitstun = 18; b.vx = 4;
  m.events.push({ type: 'hit', x: b.x - 24, y: 96, dmg: 11, heavy: true, combo: 2 });
  return m;
}

// 2-throw: JUNO grabs KOBO and lifts him overhead — the throw break moment.
export function shotThrow() {
  const m = base('juno', 'kobo', 202);
  const [a, b] = m.fighters;
  m.round = 1; m.timer = 47 * 60;
  a.x = 600; b.x = 648; a.facing = 1; b.facing = -1;
  a.hp = 88; b.hp = 74; a.hpGhost = 88; b.hpGhost = 80;
  a.meter = 60; b.meter = 55;
  a.state = 'throw'; a.t = 14; a.throwVictim = b;
  b.state = 'thrown'; b.t = 6; b.y = 88; b.vy = 4; b.vx = 3;
  m.events.push({ type: 'throw', x: a.x + 30, y: 90, slot: 0 });
  m.events.push({ type: 'hit', x: b.x, y: 130, dmg: 14, heavy: true, combo: 1, throw: true });
  return m;
}

// 3-super: MIRA's Five Fan Tempest — full SUPER meter, five blades filling
// half the screen, JUNO caught in a block pose.
export function shotSuper() {
  const m = base('mira', 'juno', 303);
  const [a, b] = m.fighters;
  m.round = 2; a.rounds = 1; b.rounds = 1;
  m.timer = 41 * 60;
  a.x = 480; b.x = 760; a.facing = 1; b.facing = -1;
  a.hp = 66; b.hp = 58; a.hpGhost = 66; b.hpGhost = 64;
  a.meter = 100; b.meter = 82;
  a.state = 'attack'; a.atk = a.def.super; a.atkKind = 'super'; a.t = a.def.super.startup + 1;
  b.state = 'block'; b.t = 4; b.blocking = true;
  for (let i = 0; i < 5; i++) {
    m.projectiles.push({
      x: 560 + i * 52, y: 96 + (i - 2) * -12, vx: 10, vy: (i - 2) * 0.9,
      dmg: 6, size: 14, owner: 0, kind: 'fanburst', life: 120, hit: false,
    });
  }
  m.events.push({ type: 'super', x: a.x, y: 80, name: a.def.super.name, slot: 0 });
  m.events.push({ type: 'projectile', x: a.x + 44, y: 92, slot: 0, big: false });
  return m;
}

// 4-ko: the match end — KOBO down, lantern and straw hat scattered, JUNO
// in a victory pose, "JUNO WINS!" and the round pips 2-0.
export function shotKo() {
  const m = base('kobo', 'juno', 404);
  const [a, b] = m.fighters;
  m.round = 2; a.rounds = 0; b.rounds = 2;
  m.timer = 18 * 60;
  m.phase = 'matchend'; m.phaseT = 40;
  m.winner = 1; m.roundWinner = 1;
  a.x = 520; b.x = 760; a.facing = 1; b.facing = -1;
  a.hp = 0; a.hpGhost = 0; b.hp = 34; b.hpGhost = 34;
  a.meter = 20; b.meter = 40;
  a.state = 'ko'; a.t = 30;
  b.state = 'win'; b.t = 20;
  m.announce = 'JUNO WINS!';
  m.events.push({ type: 'ko', x: a.x, y: 60, winner: 1 });
  return m;
}

export const SHOTS = { cover: shotCover, throw: shotThrow, super: shotSuper, ko: shotKo };
