// Node-side verification for the fight simulation (not part of the entry):
// runs AI vs AI full matches, checks a match completes, and checks that the
// same seed replays to the same result. Run: node test-sim.mjs
import { createMatch, stepMatch, mulberry32 } from './game/src/combat.js';
import { createAi, aiInput } from './game/src/ai.js';
import { FIGHTERS } from './game/src/fighters.js';

function runMatch(p1, p2, seed) {
  const m = createMatch(p1, p2, mulberry32(seed));
  const a1 = createAi('HARD', mulberry32(seed + 1));
  const a2 = createAi('HARD', mulberry32(seed + 2));
  let steps = 0;
  let hits = 0, blocks = 0, throws = 0, supers = 0;
  while (m.phase !== 'matchend' && steps < 60000) {
    stepMatch(m, aiInput(a1, m, m.fighters[0]), aiInput(a2, m, m.fighters[1]));
    for (const ev of m.events) {
      if (ev.type === 'hit') hits += 1;
      if (ev.type === 'block') blocks += 1;
      if (ev.type === 'throw') throws += 1;
      if (ev.type === 'super') supers += 1;
    }
    steps += 1;
  }
  const w = m.winner >= 0 ? m.fighters[m.winner].def.id : 'draw';
  return { steps, winner: w, hp: m.fighters.map((f) => f.hp), rounds: m.fighters.map((f) => f.rounds), hits, blocks, throws, supers, phase: m.phase };
}

let ok = true;
// 1. every pairing completes a full match
for (const a of FIGHTERS) {
  for (const b of FIGHTERS) {
    if (a.id === b.id) continue;
    const r = runMatch(a.id, b.id, 12345);
    const good = r.phase === 'matchend' && r.winner !== 'draw' && r.hits > 0;
    if (!good) { ok = false; console.log('FAIL', a.id, 'vs', b.id, JSON.stringify(r)); }
  }
}
console.log('all 30 pairings complete:', ok);

// 2. determinism: same seed, same result
const r1 = runMatch('bram', 'mira', 20261130);
const r2 = runMatch('bram', 'mira', 20261130);
const same = JSON.stringify(r1) === JSON.stringify(r2);
console.log('replay identical:', same, JSON.stringify(r1));
if (!same) { ok = false; console.log('r2:', JSON.stringify(r2)); }

// 3. different seeds still finish
const r3 = runMatch('kobo', 'juno', 777);
console.log('kobo vs juno seed 777:', JSON.stringify(r3));
if (r3.phase !== 'matchend') ok = false;

console.log(ok ? 'SIM OK' : 'SIM FAIL');
process.exit(ok ? 0 : 1);
