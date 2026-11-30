// render.js — everything the player sees: the living rooftop stage, the six
// fighters' procedural silhouettes, the HUD, and all hit feedback (sparks,
// shockwave rings, damage numbers, shake, flashes). Canvas 2D only, no
// images, no network. The stage animates from a frame counter so a frozen
// screenshot state still shows lanterns, fireworks and petals mid-motion.

import { FIGHTERS } from './fighters.js';

export const W = 1280;
export const H = 720;
export const FLOOR = 600; // canvas y of the rooftop floor

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const fx = {
    particles: [], rings: [], numbers: [],
    shake: 0, flash: 0, flashColor: '#ffffff', slowTint: 0,
    fireworks: [], petals: [], clouds: [],
  };
  for (let i = 0; i < 26; i++) {
    fx.petals.push({ x: Math.random() * W, y: Math.random() * H, s: 2 + Math.random() * 3, v: 0.4 + Math.random() * 0.7, ph: Math.random() * 6.28, kind: i % 3 });
  }
  for (let i = 0; i < 4; i++) {
    fx.clouds.push({ x: Math.random() * W, y: 60 + i * 38 + Math.random() * 20, s: 60 + Math.random() * 70, v: 0.12 + Math.random() * 0.15 });
  }
  return { ctx, fx };
}

// ---- effects spawned from combat events ----------------------------------
// Combat events carry y as height above the floor (fighter-local); the
// canvas wants absolute pixels, so convert once here.
function cy(evY) { return FLOOR - evY; }

export function spawnFx(r, ev, time) {
  const fx = r.fx;
  if (ev.type === 'hit') {
    const hx = ev.x, hy = cy(ev.y);
    const n = ev.heavy ? 16 : 9;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, sp = 2 + Math.random() * (ev.heavy ? 7 : 4);
      fx.particles.push({
        x: hx, y: hy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 22 + Math.random() * 10, max: 32, size: 2 + Math.random() * 3.5,
        color: ev.super ? '#ff5d2e' : ev.heavy ? '#ffd23e' : '#ffe9a8', grav: 0.25,
      });
    }
    fx.rings.push({ x: hx, y: hy, r: 6, maxR: ev.heavy ? 78 : 46, life: 16, max: 16, color: ev.super ? '#ff7a3d' : '#ffe9a8', width: ev.heavy ? 5 : 3 });
    fx.numbers.push({ x: hx + 14, y: hy - 26, text: String(ev.dmg), life: 42, color: ev.super ? '#ff4d2e' : ev.heavy ? '#ffb13d' : '#ffe9a8', size: ev.super ? 40 : ev.heavy ? 30 : 20 });
    if (ev.combo >= 2) fx.numbers.push({ x: hx - 40, y: hy - 62, text: ev.combo + ' HITS!', life: 46, color: '#7df9ff', size: 26 });
    if (ev.throw) fx.numbers.push({ x: hx, y: hy - 66, text: 'THROW!', life: 46, color: '#ff8ad8', size: 24 });
    fx.shake = Math.max(fx.shake, ev.super ? 13 : ev.heavy ? 8 : 4);
    if (ev.super) { fx.flash = 0.55; fx.flashColor = '#ffffff'; }
  } else if (ev.type === 'block') {
    const hx = ev.x, hy = cy(ev.y);
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, sp = 2 + Math.random() * 4;
      fx.particles.push({ x: hx, y: hy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 16, max: 16, size: 2 + Math.random() * 2, color: '#6db7ff', grav: 0.1 });
    }
    fx.rings.push({ x: hx, y: hy, r: 4, maxR: 34, life: 12, max: 12, color: '#6db7ff', width: 3 });
    fx.numbers.push({ x: hx + 10, y: hy - 24, text: 'CHIP ' + ev.dmg, life: 34, color: '#8ec9ff', size: 16 });
    fx.shake = Math.max(fx.shake, 2);
  } else if (ev.type === 'ko') {
    fx.shake = 16;
    fx.flash = 0.4; fx.flashColor = '#000000';
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * 6.28, sp = 2 + Math.random() * 8;
      fx.particles.push({ x: ev.x, y: cy(ev.y), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 40, max: 40, size: 2 + Math.random() * 4, color: i % 2 ? '#ffd23e' : '#ff5d2e', grav: 0.3 });
    }
  } else if (ev.type === 'throw') {
    fx.rings.push({ x: ev.x, y: cy(ev.y), r: 6, maxR: 60, life: 14, max: 14, color: '#ff8ad8', width: 4 });
  } else if (ev.type === 'super') {
    fx.flash = 0.35; fx.flashColor = '#fff3c4';
    fx.rings.push({ x: ev.x, y: cy(ev.y), r: 10, maxR: 190, life: 24, max: 24, color: '#ff9d2e', width: 6 });
  } else if (ev.type === 'projectile') {
    for (let i = 0; i < 6; i++) {
      fx.particles.push({ x: ev.x, y: cy(ev.y), vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, life: 14, max: 14, size: 2, color: ev.big ? '#ff7a3d' : '#ffb13d', grav: 0 });
    }
  } else if (ev.type === 'jump' || ev.type === 'land') {
    for (let i = 0; i < 5; i++) {
      fx.particles.push({ x: ev.x + (Math.random() - 0.5) * 30, y: FLOOR, vx: (Math.random() - 0.5) * 1.6, vy: -Math.random() * 1.2, life: 16, max: 16, size: 2.5, color: '#b9a58c', grav: 0.05 });
    }
  }
}

function stepFx(r) {
  const fx = r.fx;
  fx.shake *= 0.86; if (fx.shake < 0.3) fx.shake = 0;
  fx.flash *= 0.82; if (fx.flash < 0.02) fx.flash = 0;
  for (const p of fx.particles) { p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.life -= 1; }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const g of fx.rings) { g.r += (g.maxR - g.r) * 0.22; g.life -= 1; }
  fx.rings = fx.rings.filter((g) => g.life > 0);
  for (const n of fx.numbers) { n.y -= 1.1; n.life -= 1; }
  fx.numbers = fx.numbers.filter((n) => n.life > 0);
  for (const c of fx.clouds) { c.x += c.v; if (c.x - c.s > W) c.x = -c.s; }
  for (const p of fx.petals) {
    p.y += p.v; p.x += Math.sin(p.ph + p.y * 0.02) * 0.6; p.ph += 0.02;
    if (p.y > H) { p.y = -8; p.x = Math.random() * W; }
  }
}

// ---- stage ----------------------------------------------------------------
function drawStage(r, time) {
  const { ctx } = r;
  // dusk sky
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR);
  sky.addColorStop(0, '#160d2e');
  sky.addColorStop(0.45, '#3b1f4d');
  sky.addColorStop(0.8, '#7a2e4d');
  sky.addColorStop(1, '#a34a3f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, FLOOR + 4);
  // stars
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 317) % W, sy = (i * 173) % 210;
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(time * 0.02 + i));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // moon + halo
  const mx = 1050, my = 105;
  const halo = ctx.createRadialGradient(mx, my, 20, mx, my, 130);
  halo.addColorStop(0, 'rgba(255,236,180,0.55)');
  halo.addColorStop(1, 'rgba(255,236,180,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 130, my - 130, 260, 260);
  ctx.fillStyle = '#ffedb0';
  ctx.beginPath(); ctx.arc(mx, my, 46, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(230,190,110,0.5)';
  ctx.beginPath(); ctx.arc(mx - 14, my - 8, 9, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 12, my + 14, 6, 0, 6.29); ctx.fill();
  // drifting clouds
  ctx.fillStyle = 'rgba(90,60,110,0.55)';
  for (const c of r.fx.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.s, c.s * 0.28, 0, 0, 6.29);
    ctx.ellipse(c.x + c.s * 0.5, c.y + 6, c.s * 0.6, c.s * 0.2, 0, 0, 6.29);
    ctx.fill();
  }
  // distant pagoda rooftops
  ctx.fillStyle = '#241534';
  for (const [bx, bw, bh] of [[40, 260, 150], [330, 200, 110], [700, 240, 130], [1000, 280, 170]]) {
    ctx.beginPath();
    ctx.moveTo(bx, FLOOR - bh);
    ctx.quadraticCurveTo(bx + bw / 2, FLOOR - bh - 46, bx + bw, FLOOR - bh);
    ctx.lineTo(bx + bw - 14, FLOOR - bh + 26);
    ctx.lineTo(bx + 14, FLOOR - bh + 26);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(bx + bw * 0.3, FLOOR - bh - 34, bw * 0.4, 40);
  }
  // fireworks: a burst every ~4 seconds at a drifting sky position
  const fwCycle = 260;
  const fwT = time % fwCycle;
  if (fwT < 46) {
    const fx0 = 260 + ((Math.floor(time / fwCycle) * 431) % 760);
    const fy = 90 + ((Math.floor(time / fwCycle) * 197) % 120);
    const cols = ['#ffd23e', '#ff5d8f', '#7df9ff', '#b8ff9d'];
    const col = cols[Math.floor(time / fwCycle) % cols.length];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.28 + fwT * 0.02;
      const rr = fwT * 2.6;
      ctx.globalAlpha = Math.max(0, 1 - fwT / 46);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(fx0 + Math.cos(a) * rr, fy + Math.sin(a) * rr * 0.9, 2.6, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // swaying lantern strings
  drawLanternString(r, 90, 96, 5, time, 0);
  drawLanternString(r, 700, 70, 4, time, 1.7);
  // rooftop floor
  const fl = ctx.createLinearGradient(0, FLOOR, 0, H);
  fl.addColorStop(0, '#5a2e2a');
  fl.addColorStop(0.25, '#3e201f');
  fl.addColorStop(1, '#241114');
  ctx.fillStyle = fl;
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = 'rgba(255,180,120,0.25)';
  ctx.fillRect(0, FLOOR, W, 3);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(0, FLOOR + 14 + i * 13); ctx.lineTo(W, FLOOR + 14 + i * 13); ctx.stroke();
  }
  for (let i = 0; i <= 16; i++) {
    const x0 = i * 80;
    ctx.beginPath(); ctx.moveTo(x0, FLOOR); ctx.lineTo(x0 - 90, H); ctx.stroke();
  }
  // falling petals / fireflies
  for (const p of r.fx.petals) {
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = p.kind === 0 ? '#ffb3c8' : p.kind === 1 ? '#ffe9a8' : '#c9f7ff';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.s, p.s * 0.55, Math.sin(p.ph) * 0.8, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // foreground depth: big soft lanterns at the frame edges
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ff9d2e';
  ctx.beginPath(); ctx.ellipse(28, H - 30, 90, 120, 0.2, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ff5d8f';
  ctx.beginPath(); ctx.ellipse(W - 20, H - 44, 80, 110, -0.2, 0, 6.29); ctx.fill();
  ctx.globalAlpha = 1;
}

function drawLanternString(r, x0, y0, count, time, phase) {
  const { ctx } = r;
  ctx.strokeStyle = 'rgba(20,8,20,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0 - 20, y0 - 26); ctx.quadraticCurveTo(x0 + count * 62, y0 + 26, x0 + count * 124 + 20, y0 - 26); ctx.stroke();
  for (let i = 0; i < count; i++) {
    const lx = x0 + i * 62 + 30;
    const sway = Math.sin(time * 0.03 + phase + i * 0.9) * 7;
    const ly = y0 + 12 + Math.sin((i / count) * 3.14) * 22;
    const hue = i % 3 === 0 ? '#ff5d3d' : i % 3 === 1 ? '#ff9d2e' : '#ffd23e';
    ctx.save();
    ctx.translate(lx + sway, ly);
    ctx.rotate(Math.sin(time * 0.03 + phase + i * 0.9) * 0.14);
    ctx.fillStyle = hue;
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 19, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-15, -4, 30, 3);
    ctx.fillRect(-15, 4, 30, 2);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.ellipse(-4, -3, 4, 5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7a1e08';
    ctx.fillRect(-4, -22, 8, 4);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-2, 19, 4, 10);
    ctx.restore();
  }
}

// ---- fighters -------------------------------------------------------------
// Pose parameters per state; each fighter is drawn from the same humanoid
// skeleton, but build / hat / weapon / colour make the silhouette distinct.
function poseFor(f, time) {
  const p = { lean: 0, crouch: 0, armF: 0.5, armB: -0.4, legF: 0.15, legB: -0.15, weapon: 0, hop: 0, flip: false, lie: false, guard: false };
  const t = f.t;
  switch (f.state) {
    case 'idle':
      p.hop = Math.sin(time * 0.09 + f.slot * 2.1) * 2.2;
      p.armF = 0.5 + Math.sin(time * 0.09 + f.slot) * 0.08;
      p.armB = -0.4 + Math.cos(time * 0.07 + f.slot) * 0.06;
      break;
    case 'walk': {
      const s = Math.sin(t * 0.55);
      p.legF = s * 0.55; p.legB = -s * 0.55; p.armF = -s * 0.3; p.armB = s * 0.3; p.lean = 0.08;
      break;
    }
    case 'jump': p.legF = 0.7; p.legB = -0.5; p.armF = -0.9; p.armB = -1.2; break;
    case 'attack': {
      const mv = f.atk; const k = f.atkKind;
      const windup = t <= mv.startup;
      if (k === 'light') { p.armF = windup ? -0.6 : 1.55; p.lean = windup ? -0.06 : 0.22; p.weapon = windup ? -0.4 : 1.2; }
      else if (k === 'heavy') { p.armF = windup ? -1.6 : 1.3; p.armB = windup ? -1.2 : 0.8; p.lean = windup ? -0.18 : 0.3; p.weapon = windup ? -1.8 : 1.5; p.legF = 0.4; }
      else if (k === 'special' || k === 'super') {
        const kind = mv.kind;
        if (kind === 'projectile' || kind === 'bigball' || kind === 'fanburst') { p.armF = 1.5; p.armB = 1.3; p.lean = 0.24; }
        else if (kind === 'dash' || kind === 'dashmulti') { p.lean = 0.42; p.armF = 1.4; p.legF = 0.6; p.legB = -0.6; }
        else if (kind === 'slam' || kind === 'quake') { p.armF = windup ? -2.2 : 1.9; p.lean = windup ? -0.25 : 0.35; p.weapon = windup ? -2.4 : 1.8; }
        else if (kind === 'sweep' || kind === 'spin') { p.armF = 1.9; p.armB = -1.9; p.lean = 0.2; p.crouch = 8; }
        else if (kind === 'uppercut') { p.armF = -1.9; p.lean = -0.15; p.hop = -6; }
      }
      break;
    }
    case 'block': p.guard = true; p.armF = 1.1; p.armB = 0.9; p.crouch = 6; p.lean = -0.08; break;
    case 'blockstun': p.guard = true; p.armF = 1.1; p.armB = 0.9; p.lean = -0.16; break;
    case 'hitstun': p.lean = (f.hitstun || 10) >= 16 ? -0.42 : -0.2; p.armF = -1.2; p.armB = -0.9; p.legF = -0.2; break;
    case 'throw': p.armF = -1.7; p.armB = -1.5; p.lean = -0.12; break;
    case 'thrown': p.flip = true; p.armF = -1.4; p.armB = 1.2; p.legF = 0.5; p.legB = -0.4; break;
    case 'down': case 'ko': p.lie = true; break;
    case 'win': p.armF = -2.6; p.armB = 0.4; p.lean = -0.1; p.hop = Math.sin(time * 0.12) * 2; break;
    case 'intro': p.armF = -0.8; p.armB = -0.8; p.hop = t < 30 ? -Math.sin((t / 30) * 3.14) * 90 : 0; break;
    default: break;
  }
  return p;
}

function drawFighter(r, f, time, scale) {
  const { ctx } = r;
  const d = f.def;
  const s = (scale || 1) * (d.height / 132);
  const p = poseFor(f, time);
  const groundY = FLOOR - f.y;
  const fx = f.x;

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(fx, groundY + 6, 44 * s * (1 - Math.min(0.5, f.y / 300)), 8, 0, 0, 6.29);
  ctx.fill();

  ctx.save();
  ctx.translate(fx, groundY);
  if (p.lie) {
    ctx.rotate(f.facing * 1.45);
    ctx.translate(0, -14 * s);
  } else if (p.flip) {
    ctx.rotate(f.facing * 2.6);
    ctx.translate(0, -20 * s);
  }
  ctx.scale(f.facing * s, s);
  ctx.translate(0, p.hop);
  ctx.translate(0, p.crouch);
  ctx.rotate(p.lean);

  const hipY = -58, shoulderY = -104, headY = -122;
  const bulk = d.bulk;
  const legW = 11 * bulk, torsoW = 30 * bulk;

  // back leg
  ctx.strokeStyle = d.dark; ctx.lineWidth = legW; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(Math.sin(p.legB) * 26, -6); ctx.stroke();
  // back arm
  ctx.strokeStyle = d.dark; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(0, shoulderY); ctx.lineTo(Math.sin(p.armB) * 26, shoulderY + 34 + Math.cos(p.armB) * 8); ctx.stroke();

  // torso / outfit
  if (d.build === 'robe' || d.build === 'kimono' || d.build === 'dancer') {
    // flowing robe / skirt: wide trapezoid, sways with idle time
    const sway = Math.sin(time * 0.09 + f.slot * 2) * 3;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.moveTo(-torsoW / 2, shoulderY + 4);
    ctx.quadraticCurveTo(-torsoW / 2 - 8, hipY - 10, -torsoW * 0.72 + sway, -4);
    ctx.lineTo(torsoW * 0.72 + sway, -4);
    ctx.quadraticCurveTo(torsoW / 2 + 8, hipY - 10, torsoW / 2, shoulderY + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = d.dark;
    ctx.fillRect(-torsoW / 2, shoulderY + 2, torsoW, 7);
    // sash / belt
    ctx.fillStyle = d.accent;
    ctx.fillRect(-torsoW / 2 - 1, hipY - 16, torsoW + 2, 6);
  } else {
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.ellipse(0, (shoulderY + hipY) / 2 + 4, torsoW / 2 + 2, (hipY - shoulderY) / 2 + 6, 0, 0, 6.29);
    ctx.fill();
    if (d.build === 'smith') { // apron
      ctx.fillStyle = d.dark;
      ctx.beginPath(); ctx.moveTo(-torsoW / 2 + 4, shoulderY + 8); ctx.lineTo(torsoW / 2 - 4, shoulderY + 8); ctx.lineTo(torsoW / 2 - 8, hipY); ctx.lineTo(-torsoW / 2 + 8, hipY); ctx.closePath(); ctx.fill();
    }
    if (d.build === 'boxer') { // shorts
      ctx.fillStyle = d.dark;
      ctx.fillRect(-torsoW / 2, hipY - 6, torsoW, 16);
    }
  }
  // front leg (not for robe builds: robe covers legs, show a foot)
  if (d.build === 'robe' || d.build === 'kimono' || d.build === 'dancer') {
    ctx.fillStyle = d.dark;
    ctx.beginPath(); ctx.ellipse(Math.sin(p.legF) * 10, -4, 9, 5, 0, 0, 6.29); ctx.fill();
  } else {
    ctx.strokeStyle = d.skin; ctx.lineWidth = legW;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(Math.sin(p.legF) * 26, -6); ctx.stroke();
  }
  // head
  ctx.fillStyle = d.skin;
  ctx.beginPath(); ctx.arc(6, headY, 13, 0, 6.29); ctx.fill();
  // headgear
  if (d.hat === 'straw') {
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath(); ctx.ellipse(6, headY - 8, 24, 6, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, headY - 11, 12, 6, 0, 0, 6.29); ctx.fill();
  } else if (d.hat === 'hood') {
    ctx.fillStyle = d.dark;
    ctx.beginPath(); ctx.arc(4, headY - 2, 15, 0.6, 5.4); ctx.fill();
    ctx.fillStyle = '#1c1030';
    ctx.fillRect(10, headY - 4, 8, 4); // eye slit
  } else if (d.hat === 'bandana') {
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath(); ctx.arc(6, headY - 5, 13.5, 3.4, 6.0); ctx.fill();
    ctx.fillRect(-8, headY - 16, 6, 16);
  } else if (d.hat === 'veil') {
    ctx.fillStyle = d.accent; ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.moveTo(6, headY - 12); ctx.quadraticCurveTo(26, headY - 20, 20, headY + 16); ctx.lineTo(2, headY + 10); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  } else if (d.hat === 'bun') {
    ctx.fillStyle = '#241a1a';
    ctx.beginPath(); ctx.arc(6, headY - 12, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ff5d8f';
    ctx.fillRect(0, headY - 20, 12, 3);
  } else if (d.hat === 'headband') {
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(-7, headY - 12, 26, 5);
    ctx.fillRect(-10, headY - 12, 5, 14);
  }
  // front arm + weapon
  const handX = Math.sin(p.armF) * 30;
  const handY = shoulderY + 34 + Math.cos(p.armF) * 8;
  ctx.strokeStyle = d.skin; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(0, shoulderY); ctx.lineTo(handX, handY); ctx.stroke();
  drawWeapon(r, d, handX, handY, p, time);

  // block tint
  if (p.guard) {
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#4da6ff';
    ctx.beginPath(); ctx.ellipse(14, shoulderY + 20, 16, 34, 0.3, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // super aura
  if (f.state === 'attack' && f.atkKind === 'super') {
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(time * 0.3);
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.arc(fx, groundY - 70 * s, 64 * s, 0, 6.29); ctx.fill();
    ctx.restore();
  }
}

function drawWeapon(r, d, hx, hy, p, time) {
  const { ctx } = r;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(p.weapon);
  if (d.weapon === 'lantern') {
    ctx.fillStyle = '#ffb13d';
    ctx.beginPath(); ctx.ellipse(10, 8, 11, 14, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#7a4a08'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, -6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,233,168,0.9)';
    ctx.beginPath(); ctx.arc(14, 6, 4, 0, 6.29); ctx.fill();
  } else if (d.weapon === 'twinblades') {
    ctx.strokeStyle = '#dfe6ff'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, 12); ctx.stroke();
  } else if (d.weapon === 'hammer') {
    ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(26, -22); ctx.stroke();
    ctx.fillStyle = '#5a5a66';
    ctx.fillRect(18, -34, 22, 16);
    ctx.fillStyle = '#c9c9d6';
    ctx.fillRect(36, -34, 6, 16);
  } else if (d.weapon === 'ribbon') {
    ctx.strokeStyle = d.accent; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(22, -18 + Math.sin(time * 0.2) * 8, 44, -6 + Math.sin(time * 0.16) * 12);
    ctx.quadraticCurveTo(58, 2, 66, -10);
    ctx.stroke();
  } else if (d.weapon === 'fan') {
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (let i = 0; i <= 6; i++) {
      const a = -0.9 + (i / 6) * 1.8;
      ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = d.dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, -10); ctx.stroke();
  } else if (d.weapon === 'gloves') {
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath(); ctx.arc(4, 2, 10, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-2, -4, 12, 4);
  }
  ctx.restore();
}

// ---- HUD ------------------------------------------------------------------
function bar(r, x, y, w, h, frac, ghost, flip, color) {
  const { ctx } = r;
  ctx.fillStyle = '#0c0616';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x, y, w, h);
  const gw = w * Math.max(0, Math.min(1, ghost));
  const fw = w * Math.max(0, Math.min(1, frac));
  ctx.fillStyle = '#ffe9a8';
  if (flip) ctx.fillRect(x + w - gw, y, gw, h); else ctx.fillRect(x, y, gw, h);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color); grad.addColorStop(1, '#ffd23e');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h); else ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
}

function drawHud(r, m, time) {
  const { ctx } = r;
  const [a, b] = m.fighters;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  // names
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(a.def.name, 40, 30);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.name, 1240, 30);
  ctx.textAlign = 'left';
  // health bars (thick, readable when shrunk)
  bar(r, 40, 40, 500, 26, a.hp / 100, a.hpGhost / 100, false, '#ff4d3d');
  bar(r, 740, 40, 500, 26, b.hp / 100, b.hpGhost / 100, true, '#ff4d3d');
  // round pips, big
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.rounds ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(52 + i * 30, 84, 10, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = i < b.rounds ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1228 - i * 30, 84, 10, 0, 6.29); ctx.fill();
    ctx.stroke();
  }
  // timer: big bold number in a ring
  const secs = Math.ceil(m.timer / 60);
  ctx.fillStyle = '#0c0616';
  ctx.beginPath(); ctx.arc(640, 56, 36, 0, 6.29); ctx.fill();
  ctx.strokeStyle = secs <= 10 ? '#ff4d3d' : '#ffe9a8'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = secs <= 10 ? '#ff6b5d' : '#fff';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(secs), 640, 70);
  ctx.textAlign = 'left';
  // SUPER meters, bottom corners
  drawMeter(r, 40, 668, a, false, time);
  drawMeter(r, 984, 668, b, true, time);
  // round label
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ROUND ' + m.round + ' / 3', 640, 122);
  ctx.textAlign = 'left';
}

function drawMeter(r, x, y, f, flip, time) {
  const { ctx } = r;
  const w = 256, h = 16;
  ctx.fillStyle = '#0c0616';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#2a1a3a';
  ctx.fillRect(x, y, w, h);
  const mw = w * (f.meter / 100);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ff9d2e'); grad.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - mw, y, mw, h); else ctx.fillRect(x, y, mw, h);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = f.meter >= 100 ? (Math.sin(time * 0.25) > 0 ? '#ffd23e' : '#fff') : '#cbb8e8';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(f.meter >= 100 ? 'SUPER READY!' : 'SUPER', flip ? x + w : x, y - 6);
  ctx.textAlign = 'left';
}

// ---- screens ---------------------------------------------------------------
function drawTitle(r, m, time) {
  const { ctx } = r;
  if (m) {
    // the demo fight runs behind the title, but its round announcements
    // would bleed through the dim overlay onto the subtitle
    const saved = m.announce;
    m.announce = '';
    drawFightFrame(r, m, time, true);
    m.announce = saved;
    ctx.fillStyle = 'rgba(12,6,22,0.55)';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 92px sans-serif';
  ctx.shadowColor = '#ff5d2e'; ctx.shadowBlur = 34;
  ctx.fillText('LANTERN BRAWL', 640, 240);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff8ad8';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('— Rooftop Rumble —', 640, 288);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(Math.sin(time * 0.08) > -0.2 ? 'PRESS ENTER OR CLICK TO START' : '', 640, 380);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#cbb8e8';
  ctx.fillText('6 fighters  ·  2 players on one keyboard  ·  best of 3 rounds, 60 seconds', 640, 430);
  ctx.fillText('P1: A/D move · W jump · S block · F/G/H attacks · T throw · R super', 640, 462);
  ctx.fillText('P2: Arrows · , . / attacks · M throw · N super', 640, 492);
  ctx.textAlign = 'left';
}

function drawSelect(r, sel, time) {
  const { ctx } = r;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 84);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#cbb8e8';
  ctx.fillText(sel.mode === 1 ? 'PLAYER 1 — pick a fighter (mouse or A/D + Enter)' : 'PLAYER 2 — pick a fighter (mouse or ←/→ + Enter)', 640, 116);
  const cw = 186, ch = 300, gap = 14;
  const x0 = (W - (cw * 6 + gap * 5)) / 2;
  const y0 = 150;
  sel.cards = [];
  FIGHTERS.forEach((f, i) => {
    const x = x0 + i * (cw + gap);
    const cur = (sel.mode === 1 ? sel.p1 : sel.p2) === i;
    const picked = sel.p1 === i || sel.p2 === i;
    // dark card always: a fighter-coloured fill would swallow the portrait
    ctx.fillStyle = 'rgba(20,10,34,0.92)';
    ctx.globalAlpha = picked && !cur ? 0.55 : 1;
    ctx.fillRect(x, y0, cw, ch);
    ctx.globalAlpha = 1;
    if (cur) {
      ctx.strokeStyle = f.color; ctx.lineWidth = 8;
      ctx.strokeRect(x - 4, y0 - 4, cw + 8, ch + 8);
    }
    ctx.strokeStyle = cur ? '#ffe9a8' : '#5a3a6a';
    ctx.lineWidth = cur ? 5 : 2;
    ctx.strokeRect(x, y0, cw, ch);
    // portrait: the fighter bust, drawn by the same renderer; fake.y lifts
    // the ground line into the card (FLOOR - y = card ground).
    const fake = { def: f, x: x + cw / 2, y: FLOOR - (y0 + 200), facing: 1, state: 'idle', t: 0, slot: i, atk: null, atkKind: null, hitstun: 0 };
    drawFighter(r, fake, time, 1.15);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(f.name, x + cw / 2, y0 + 218);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(f.title, x + cw / 2, y0 + 244);
    ctx.fillStyle = '#cbb8e8';
    ctx.font = '15px sans-serif';
    ctx.fillText('SUPER: ' + f.superName, x + cw / 2, y0 + 270, cw - 12);
    ctx.fillText('Reach: ' + f.light.range + ' / ' + f.heavy.range, x + cw / 2, y0 + 290);
    if (sel.p1 === i) { ctx.fillStyle = '#7df9ff'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('◀ P1', x + cw / 2, y0 + 34); }
    if (sel.p2 === i) { ctx.fillStyle = '#ff8ad8'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('P2 ▶', x + cw / 2, y0 + 52); }
    sel.cards.push({ x, y: y0, w: cw, h: ch, idx: i });
  });
  // difficulty + mode row
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('CPU DIFFICULTY', 640, 500);
  sel.diffCards = [];
  ['EASY', 'NORMAL', 'HARD'].forEach((d, i) => {
    const x = 640 - 260 + i * 180;
    const cur = sel.difficulty === d;
    ctx.fillStyle = cur ? '#ff9d2e' : 'rgba(20,10,34,0.9)';
    ctx.fillRect(x, 516, 160, 52);
    ctx.strokeStyle = cur ? '#ffe9a8' : '#5a3a6a'; ctx.lineWidth = cur ? 4 : 2;
    ctx.strokeRect(x, 516, 160, 52);
    ctx.fillStyle = cur ? '#1c1030' : '#fff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(d, x + 80, 550);
    sel.diffCards.push({ x, y: 516, w: 160, h: 52, diff: d });
  });
  ctx.fillStyle = '#cbb8e8';
  ctx.font = '19px sans-serif';
  ctx.fillText('1P vs CPU  [1]      2 PLAYERS  [2]      —  current: ' + (sel.vsCpu ? '1P vs CPU' : '2 PLAYERS'), 640, 606);
  ctx.fillText('EASY: walks in and pokes  ·  NORMAL: blocks and mixes  ·  HARD: blocks, punishes, throws', 640, 640);
  ctx.textAlign = 'left';
}

// ---- fight frame ------------------------------------------------------------
function drawFightFrame(r, m, time, dim) {
  const { ctx } = r;
  ctx.save();
  if (r.fx.shake > 0) {
    ctx.translate((Math.random() - 0.5) * r.fx.shake, (Math.random() - 0.5) * r.fx.shake);
  }
  drawStage(r, time);
  // projectiles (their y is height above the floor, like combat events)
  for (const p of m.projectiles) {
    const py = FLOOR - p.y;
    ctx.save();
    ctx.globalAlpha = 0.9;
    const grad = ctx.createRadialGradient(p.x, py, 2, p.x, py, p.size + 14);
    grad.addColorStop(0, p.kind === 'bigball' ? '#fff3c4' : '#ffd23e');
    grad.addColorStop(0.5, '#ff7a3d');
    grad.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(p.x, py, p.size + 14, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(p.x, py, p.size * 0.55, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  // fighters (loser first so the winner draws on top during KO)
  const order = m.roundWinner === 1 ? [m.fighters[1], m.fighters[0]] : [m.fighters[0], m.fighters[1]];
  for (const f of order) drawFighter(r, f, time, 1.45);
  // shockwave rings
  for (const g of r.fx.rings) {
    ctx.globalAlpha = Math.max(0, g.life / g.max);
    ctx.strokeStyle = g.color; ctx.lineWidth = g.width;
    ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 6.29); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // particles
  for (const p of r.fx.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  drawHud(r, m, time);
  // damage numbers
  ctx.textAlign = 'center';
  for (const n of r.fx.numbers) {
    ctx.globalAlpha = Math.min(1, n.life / 18);
    ctx.font = 'bold ' + n.size + 'px sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 4;
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  // announcements
  if (m.phase === 'intro' || m.phase === 'fight') {
    const a = m.announce;
    if (m.phase === 'intro' || (m.phase === 'fight' && m.phaseT < 40 && a === 'FIGHT!')) {
      const big = a === 'FIGHT!';
      ctx.textAlign = 'center';
      ctx.font = 'bold ' + (big ? 84 : 64) + 'px sans-serif';
      ctx.shadowColor = big ? '#ff5d2e' : '#7a5cff'; ctx.shadowBlur = 28;
      ctx.fillStyle = big ? '#ffe9a8' : '#fff';
      ctx.fillText(a, 640, 330);
      ctx.shadowBlur = 0;
      ctx.textAlign = 'left';
    }
  }
  if (m.phase === 'koslow' || m.phase === 'roundend') {
    if (m.timeUp) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 76px sans-serif';
      ctx.shadowColor = '#7df9ff'; ctx.shadowBlur = 26;
      ctx.fillStyle = '#fff';
      ctx.fillText('TIME UP', 640, 330);
      ctx.shadowBlur = 0; ctx.textAlign = 'left';
    } else {
      ctx.textAlign = 'center';
      ctx.font = 'bold 110px sans-serif';
      ctx.shadowColor = '#ff2e2e'; ctx.shadowBlur = 34;
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText('K.O.', 640, 330);
      ctx.shadowBlur = 0;
      if (m.phase === 'roundend' && m.roundWinner >= 0) {
        ctx.font = 'bold 34px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.fillText(m.fighters[m.roundWinner].def.name + ' TAKES THE ROUND', 640, 392);
      }
      ctx.textAlign = 'left';
    }
  }
  if (m.phase === 'matchend') {
    ctx.textAlign = 'center';
    ctx.font = 'bold 88px sans-serif';
    ctx.shadowColor = '#ffd23e'; ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(m.fighters[m.winner].def.name + ' WINS!', 640, 300);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Press ENTER for a rematch', 640, 360);
    ctx.textAlign = 'left';
  }
  ctx.restore();
  // full-screen flash (super hit / KO)
  if (r.fx.flash > 0) {
    ctx.globalAlpha = r.fx.flash;
    ctx.fillStyle = r.fx.flashColor;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
  if (dim) return;
}

// ---- top-level draw ----------------------------------------------------------
export function draw(r, game) {
  const { ctx } = r;
  stepFx(r);
  // ghost health trails toward real hp
  if (game.match) {
    for (const f of game.match.fighters) {
      if (f.hpGhost == null) f.hpGhost = f.hp;
      f.hpGhost += (f.hp - f.hpGhost) * 0.08;
      if (Math.abs(f.hpGhost - f.hp) < 0.4) f.hpGhost = f.hp;
    }
    for (const ev of game.match.events) spawnFx(r, ev, game.time);
  }
  ctx.clearRect(0, 0, W, H);
  if (game.screen === 'title') drawTitle(r, game.demoMatch, game.time);
  else if (game.screen === 'select') { drawStage(r, game.time); drawSelect(r, game.sel, game.time); }
  else drawFightFrame(r, game.match, game.time, false);
}
