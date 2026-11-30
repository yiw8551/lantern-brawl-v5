// main.js — game entry: screens (title / select / fight), the fixed 60 Hz
// loop, keyboard + mouse input, AI opponents, sound, and the ?shot= /
// ?autotest= modes used for screenshots and verification.

import { FIGHTERS } from './fighters.js';
import { createMatch, stepMatch, mulberry32, resetMatch } from './combat.js';
import { createAi, aiInput } from './ai.js';
import { createInput, keyDown, keyUp, endFrame, wasPressed } from './input.js';
import { ensureAudio, sfx } from './audio.js';
import { createRenderer, draw, W, H } from './render.js';
import { SHOTS } from './shots.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const r = createRenderer(canvas);
const input = createInput();

const game = {
  screen: 'title', // title | select | fight
  time: 0,
  match: null,
  demoMatch: null,
  sel: { p1: 0, p2: 3, difficulty: 'NORMAL', vsCpu: true, mode: 1, cards: [], diffCards: [] },
  ai1: null, ai2: null,
  shotMode: null,
  shotFxDone: false,
};

function playEventSounds(events) {
  for (const ev of events) {
    if (ev.type === 'hit') { if (ev.super) sfx.super(); else if (ev.heavy) sfx.heavy(); else sfx.light(); }
    else if (ev.type === 'block') sfx.block();
    else if (ev.type === 'throw') sfx.throw_();
    else if (ev.type === 'super') sfx.super();
    else if (ev.type === 'ko') sfx.ko();
    else if (ev.type === 'jump') sfx.jump();
    else if (ev.type === 'projectile') sfx.fireball();
    else if (ev.type === 'fight') sfx.round();
  }
}

function startDemo() {
  const seed = (Date.now() % 2147483647) || 7;
  game.demoMatch = createMatch('kobo', 'mira', mulberry32(seed));
  game.ai1 = createAi('NORMAL', mulberry32(seed + 1));
  game.ai2 = createAi('HARD', mulberry32(seed + 2));
}

function startMatch(p1Id, p2Id, vsCpu, difficulty) {
  const seed = (Date.now() % 2147483647) || 7;
  game.match = createMatch(p1Id, p2Id, mulberry32(seed));
  game.ai1 = vsCpu ? null : createAi('NORMAL', mulberry32(seed + 1));
  game.ai2 = createAi(difficulty, mulberry32(seed + 2));
  game.vsCpu = vsCpu;
  game.screen = 'fight';
}

function stepFight() {
  const m = game.match;
  const in1 = game.vsCpu
    ? (game.ai1 ? aiInput(game.ai1, m, m.fighters[0]) : input.p1)
    : input.p1;
  const in2 = game.ai2 ? aiInput(game.ai2, m, m.fighters[1]) : input.p2;
  stepMatch(m, in1, in2);
  playEventSounds(m.events);
}

// ---- select screen ---------------------------------------------------------
function selectStep() {
  const sel = game.sel;
  const cur = sel.mode === 1 ? 'p1' : 'p2';
  if (wasPressed(input, 'KeyA') || wasPressed(input, 'ArrowLeft')) {
    sel[cur] = (sel[cur] + FIGHTERS.length - 1) % FIGHTERS.length; sfx.select();
  }
  if (wasPressed(input, 'KeyD') || wasPressed(input, 'ArrowRight')) {
    sel[cur] = (sel[cur] + 1) % FIGHTERS.length; sfx.select();
  }
  if (wasPressed(input, 'Digit1')) { sel.vsCpu = true; sfx.select(); }
  if (wasPressed(input, 'Digit2')) { sel.vsCpu = false; sfx.select(); }
  if (wasPressed(input, 'KeyE')) {
    sel.difficulty = sel.difficulty === 'EASY' ? 'NORMAL' : sel.difficulty === 'NORMAL' ? 'HARD' : 'EASY';
    sfx.select();
  }
  if (wasPressed(input, 'Enter') || wasPressed(input, 'Space')) {
    sfx.select();
    if (sel.vsCpu) {
      let cpu = Math.floor(Math.random() * FIGHTERS.length);
      if (cpu === sel.p1) cpu = (cpu + 1) % FIGHTERS.length;
      startMatch(FIGHTERS[sel.p1].id, FIGHTERS[cpu].id, true, sel.difficulty);
    } else if (sel.mode === 1) {
      sel.mode = 2;
      if (sel.p2 === sel.p1) sel.p2 = (sel.p1 + 1) % FIGHTERS.length;
    } else {
      startMatch(FIGHTERS[sel.p1].id, FIGHTERS[sel.p2].id, false, sel.difficulty);
    }
  }
}

canvas.addEventListener('click', (e) => {
  ensureAudio();
  if (game.screen === 'title') { game.screen = 'select'; sfx.select(); return; }
  if (game.screen === 'select') {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (W / rect.width);
    const y = (e.clientY - rect.top) * (H / rect.height);
    const sel = game.sel;
    for (const c of sel.cards || []) {
      if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
        if (sel.vsCpu) { sfx.select(); let cpu = Math.floor(Math.random() * FIGHTERS.length); if (cpu === c.idx) cpu = (cpu + 1) % FIGHTERS.length; startMatch(FIGHTERS[c.idx].id, FIGHTERS[cpu].id, true, sel.difficulty); return; }
        if (sel.mode === 1) { sel.p1 = c.idx; sel.mode = 2; if (sel.p2 === sel.p1) sel.p2 = (sel.p1 + 1) % FIGHTERS.length; sfx.select(); }
        else { sel.p2 = c.idx; sfx.select(); startMatch(FIGHTERS[sel.p1].id, FIGHTERS[sel.p2].id, false, sel.difficulty); }
        return;
      }
    }
    for (const d of sel.diffCards || []) {
      if (x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h) { sel.difficulty = d.diff; sfx.select(); return; }
    }
    return;
  }
});

window.addEventListener('keydown', (e) => {
  ensureAudio();
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  keyDown(input, e.code);
  if (game.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) { game.screen = 'select'; sfx.select(); }
  else if (game.screen === 'fight' && game.match && game.match.phase === 'matchend' && e.code === 'Enter') {
    resetMatch(game.match, game.match.fighters[0].def.id, game.match.fighters[1].def.id);
    sfx.round();
  }
});
window.addEventListener('keyup', (e) => keyUp(input, e.code));

// ---- fixed 60 Hz loop --------------------------------------------------------
let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    game.time += 1;
    if (game.screen === 'title') {
      if (!game.demoMatch) startDemo();
      const dm = game.demoMatch;
      stepMatch(dm, aiInput(game.ai1, dm, dm.fighters[0]), aiInput(game.ai2, dm, dm.fighters[1]));
      if (dm.phase === 'matchend' && dm.phaseT > 120) startDemo();
    } else if (game.screen === 'select') {
      selectStep();
    } else if (game.screen === 'fight') {
      stepFight();
    }
    endFrame(input);
  }
  draw(r, game);
}

// ---- modes -------------------------------------------------------------------
// ?shot=cover|throw|super|ko — frozen staged state for screenshots.
const shotName = params.get('shot');
if (shotName && SHOTS[shotName]) {
  game.shotMode = shotName;
  game.match = SHOTS[shotName]();
  game.screen = 'fight';
  game.time = 120; // fixed stage time: lanterns, fireworks and petals frozen mid-motion
  // render loop without stepping: one frozen frame, effects spawn once
  (function shotFrame() {
    requestAnimationFrame(shotFrame);
    draw(r, game);
    if (!game.shotFxDone) { game.match.events = []; game.shotFxDone = true; }
  })();
} else if (params.get('autotest') === '1') {
  // ?autotest=1&seed=N — headless AI vs AI match; result into the title.
  const seed = parseInt(params.get('seed') || '20261130', 10);
  const m = createMatch(params.get('p1') || 'bram', params.get('p2') || 'mira', mulberry32(seed));
  const a1 = createAi('HARD', mulberry32(seed + 1));
  const a2 = createAi('HARD', mulberry32(seed + 2));
  let steps = 0;
  while (m.phase !== 'matchend' && steps < 40000) {
    stepMatch(m, aiInput(a1, m, m.fighters[0]), aiInput(a2, m, m.fighters[1]));
    steps += 1;
  }
  const w = m.winner >= 0 ? m.fighters[m.winner].def.id : 'draw';
  const hp = m.fighters.map((f) => f.hp).join('-');
  const rounds = m.fighters.map((f) => f.rounds).join('-');
  const result = 'AUTOTEST seed=' + seed + ' steps=' + steps + ' winner=' + w + ' hp=' + hp + ' rounds=' + rounds;
  document.title = result;
  const div = document.createElement('div');
  div.id = 'autotest';
  div.textContent = result;
  document.body.appendChild(div);
  console.log(result);
  game.match = m;
  game.screen = 'fight';
  game.time = 120;
  (function shotFrame() {
    requestAnimationFrame(shotFrame);
    draw(r, game);
    m.events = [];
  })();
} else {
  const screen = params.get('screen');
  if (screen === 'select') game.screen = 'select';
  startDemo();
  requestAnimationFrame(frame);
}
