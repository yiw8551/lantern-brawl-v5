// audio.js — all sound is synthesized with WebAudio. No audio files, no
// network. The context is created lazily on the first user gesture so the
// page never autoplays.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  } catch (e) { ctx = null; }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(vol || 0.5, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  g.gain.value = vol || 0.5;
  if (lowpass) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = lowpass;
    src.connect(f); f.connect(g);
  } else {
    src.connect(g);
  }
  g.connect(master);
  src.start(t);
}

export const sfx = {
  light() { noise(0.07, 0.5, 3200); tone(210, 0.06, 'square', 0.25, 120); },
  heavy() { noise(0.14, 0.7, 1800); tone(130, 0.14, 'sawtooth', 0.4, 55); },
  block() { tone(880, 0.07, 'triangle', 0.35, 660); noise(0.05, 0.3, 5200); },
  throw_() { tone(300, 0.18, 'sawtooth', 0.4, 90); noise(0.12, 0.4, 1200); },
  super() {
    tone(90, 0.5, 'sawtooth', 0.5, 720);
    tone(180, 0.5, 'square', 0.25, 1440);
    noise(0.4, 0.35, 4000);
  },
  ko() {
    tone(70, 0.7, 'sawtooth', 0.6, 38);
    noise(0.5, 0.7, 900);
    tone(440, 0.35, 'square', 0.2, 110);
  },
  jump() { tone(280, 0.09, 'sine', 0.2, 520); },
  select() { tone(660, 0.08, 'triangle', 0.35); tone(990, 0.1, 'triangle', 0.3); },
  round() { tone(523, 0.12, 'square', 0.3); tone(784, 0.2, 'square', 0.3); },
  fireball() { noise(0.2, 0.4, 2600); tone(340, 0.18, 'sawtooth', 0.25, 120); },
};
