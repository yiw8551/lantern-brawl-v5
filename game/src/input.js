// input.js — keyboard (and mouse clicks for the menus) into per-fighter
// inputs. Player 1: A/D move, W jump, S block, F light, G heavy, H special,
// T throw, R super. Player 2: arrows move/jump/block, , light, . heavy,
// / special, M throw, N super. Holding away from the foe also blocks.

export function createInput() {
  return {
    keys: new Set(),
    p1: { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, super: false, throw: false },
    p2: { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false, super: false, throw: false },
    pressed: new Set(), // edge-triggered keys, consumed once per frame
  };
}

const P1_MAP = {
  KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'block',
  KeyF: 'light', KeyG: 'heavy', KeyH: 'special', KeyT: 'throw', KeyR: 'super',
};
const P2_MAP = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'block',
  Comma: 'light', Period: 'heavy', Slash: 'special', KeyM: 'throw', KeyN: 'super',
};

export function keyDown(input, code) {
  if (input.keys.has(code)) return;
  input.keys.add(code);
  input.pressed.add(code);
  const p1 = P1_MAP[code];
  if (p1) input.p1[p1] = true;
  const p2 = P2_MAP[code];
  if (p2) input.p2[p2] = true;
}

export function keyUp(input, code) {
  input.keys.delete(code);
  const p1 = P1_MAP[code];
  if (p1) input.p1[p1] = false;
  const p2 = P2_MAP[code];
  if (p2) input.p2[p2] = false;
}

// Edge-triggered presses are one-frame pulses: attacks and jumps fire once.
export function endFrame(input) {
  input.pressed.clear();
  for (const k of ['light', 'heavy', 'special', 'super', 'throw', 'jump']) {
    input.p1[k] = false;
    input.p2[k] = false;
  }
  // held keys re-assert their pulse next frame if still down
  for (const code of input.keys) {
    const p1 = P1_MAP[code];
    if (p1 && (p1 === 'light' || p1 === 'heavy' || p1 === 'special' || p1 === 'super' || p1 === 'throw' || p1 === 'jump')) input.p1[p1] = true;
    const p2 = P2_MAP[code];
    if (p2 && (p2 === 'light' || p2 === 'heavy' || p2 === 'special' || p2 === 'super' || p2 === 'throw' || p2 === 'jump')) input.p2[p2] = true;
  }
}

export function wasPressed(input, code) {
  return input.pressed.has(code);
}
