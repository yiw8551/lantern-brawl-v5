// fighters.js — the six fighters of Lantern Brawl.
// Each fighter is defined by four silhouette axes (build / outfit / headgear /
// weapon) plus a distinct move set: light / heavy / special / super / throw.
// Pure data + tiny helpers; no DOM, no canvas. Safe to import from Node tests.

export const FIGHTERS = [
  {
    id: 'kobo', name: 'KOBO', title: 'Lantern Keeper',
    color: '#ff9d2e', dark: '#c96a12', accent: '#ffe9a8', skin: '#f2c79b',
    height: 132, bulk: 1.15, speed: 3.4, jump: 13.5,
    build: 'robe', hat: 'straw', weapon: 'lantern',
    superName: 'Lantern Inferno', superDesc: 'A great fireball that fills the screen',
    light:  { name: 'Palm Slap',  range: 62,  dmg: 5,  startup: 5,  active: 3, recovery: 9,  hitstun: 11, blockstun: 12,  push: 2.5 },
    heavy:  { name: 'Lantern Swing', range: 96, dmg: 11, startup: 12, active: 4, recovery: 18, hitstun: 18, blockstun: 16, push: 5 },
    special:{ name: 'Fireball',   kind: 'projectile', range: 0, dmg: 9, startup: 14, active: 2, recovery: 22, hitstun: 16, blockstun: 16, push: 4, projSpeed: 7.5, projSize: 16 },
    super:  { name: 'Lantern Inferno', kind: 'bigball', range: 0, dmg: 26, startup: 18, active: 4, recovery: 30, hitstun: 26, blockstun: 20, push: 8, projSpeed: 6, projSize: 34 },
    throwDmg: 12,
  },
  {
    id: 'vex', name: 'VEX', title: 'Shadow Blade',
    color: '#7a5cff', dark: '#4a2fb8', accent: '#c9b8ff', skin: '#e8b98a',
    height: 118, bulk: 0.85, speed: 4.6, jump: 14.5,
    build: 'ninja', hat: 'hood', weapon: 'twinblades',
    superName: 'Shadow Tempest', superDesc: 'A blurring three-slash dash',
    light:  { name: 'Dagger Jab', range: 54,  dmg: 4,  startup: 4,  active: 3, recovery: 7,  hitstun: 10, blockstun: 10,  push: 1.5 },
    heavy:  { name: 'Twin Slash', range: 74,  dmg: 9,  startup: 9,  active: 4, recovery: 13, hitstun: 15, blockstun: 14, push: 4 },
    special:{ name: 'Shadow Rush', kind: 'dash', range: 150, dmg: 12, startup: 10, active: 6, recovery: 16, hitstun: 18, blockstun: 16, push: 6, dashSpeed: 13 },
    super:  { name: 'Shadow Tempest', kind: 'dashmulti', range: 170, dmg: 30, startup: 12, active: 10, recovery: 24, hitstun: 26, blockstun: 20, push: 8, dashSpeed: 16 },
    throwDmg: 12,
  },
  {
    id: 'bram', name: 'BRAM', title: 'Iron Smith',
    color: '#e0533d', dark: '#8f2a18', accent: '#ffc46b', skin: '#d9a06f',
    height: 152, bulk: 1.45, speed: 2.7, jump: 11.5,
    build: 'smith', hat: 'bandana', weapon: 'hammer',
    superName: 'Anvil Quake', superDesc: 'A ground-shaking hammer quake',
    light:  { name: 'Forge Jab',  range: 66,  dmg: 6,  startup: 6,  active: 3, recovery: 11, hitstun: 12, blockstun: 12,  push: 3 },
    heavy:  { name: 'Hammer Sweep', range: 118, dmg: 14, startup: 16, active: 5, recovery: 24, hitstun: 22, blockstun: 16, push: 7 },
    special:{ name: 'Quake Slam', kind: 'slam', range: 130, dmg: 16, startup: 18, active: 4, recovery: 26, hitstun: 24, blockstun: 16, push: 9 },
    super:  { name: 'Anvil Quake', kind: 'quake', range: 200, dmg: 32, startup: 20, active: 6, recovery: 30, hitstun: 28, blockstun: 20, push: 10 },
    throwDmg: 14,
  },
  {
    id: 'sable', name: 'SABLE', title: 'Ribbon Dancer',
    color: '#2ec4b6', dark: '#147a70', accent: '#b8fff4', skin: '#f2c79b',
    height: 126, bulk: 0.95, speed: 4.0, jump: 14.0,
    build: 'dancer', hat: 'veil', weapon: 'ribbon',
    superName: 'Silk Cyclone', superDesc: 'A spinning ribbon storm',
    light:  { name: 'Ribbon Flick', range: 78, dmg: 5, startup: 5, active: 3, recovery: 9, hitstun: 11, blockstun: 12, push: 2 },
    heavy:  { name: 'Ribbon Sweep', range: 108, dmg: 10, startup: 11, active: 4, recovery: 17, hitstun: 17, blockstun: 16, push: 5 },
    special:{ name: 'Silk Snare', kind: 'sweep', range: 120, dmg: 11, startup: 12, active: 5, recovery: 18, hitstun: 20, blockstun: 16, push: 6, knockdown: true },
    super:  { name: 'Silk Cyclone', kind: 'spin', range: 140, dmg: 28, startup: 14, active: 12, recovery: 26, hitstun: 26, blockstun: 20, push: 8 },
    throwDmg: 12,
  },
  {
    id: 'mira', name: 'MIRA', title: 'Fan Mistress',
    color: '#ff5d8f', dark: '#b32a58', accent: '#ffd3e2', skin: '#f6cfa4',
    height: 124, bulk: 0.95, speed: 3.8, jump: 13.5,
    build: 'kimono', hat: 'bun', weapon: 'fan',
    superName: 'Five Fan Tempest', superDesc: 'Five razor wind blades at once',
    light:  { name: 'Fan Tap',   range: 60,  dmg: 5,  startup: 5,  active: 3, recovery: 9,  hitstun: 11, blockstun: 12,  push: 2 },
    heavy:  { name: 'Fan Arc',   range: 92,  dmg: 10, startup: 11, active: 4, recovery: 16, hitstun: 17, blockstun: 16, push: 5 },
    special:{ name: 'Wind Blades', kind: 'projectile', range: 0, dmg: 8, startup: 13, active: 2, recovery: 20, hitstun: 15, blockstun: 16, push: 4, projSpeed: 9, projSize: 12, projCount: 3 },
    super:  { name: 'Five Fan Tempest', kind: 'fanburst', range: 0, dmg: 30, startup: 16, active: 4, recovery: 28, hitstun: 26, blockstun: 20, push: 8, projSpeed: 10, projSize: 14, projCount: 5 },
    throwDmg: 12,
  },
  {
    id: 'juno', name: 'JUNO', title: 'Rooftop Boxer',
    color: '#3fa7ff', dark: '#1c5fa8', accent: '#cfeaff', skin: '#c98d5f',
    height: 138, bulk: 1.3, speed: 3.6, jump: 13.0,
    build: 'boxer', hat: 'headband', weapon: 'gloves',
    superName: 'Dragon Uppercut', superDesc: 'A rising uppercut that launches',
    light:  { name: 'Quick Jab', range: 58,  dmg: 5,  startup: 4,  active: 3, recovery: 8,  hitstun: 11, blockstun: 12,  push: 2 },
    heavy:  { name: 'Body Hook', range: 72,  dmg: 12, startup: 10, active: 4, recovery: 15, hitstun: 18, blockstun: 16, push: 5 },
    special:{ name: 'Rush Punch', kind: 'dash', range: 140, dmg: 13, startup: 9, active: 5, recovery: 15, hitstun: 19, blockstun: 16, push: 6, dashSpeed: 12 },
    super:  { name: 'Dragon Uppercut', kind: 'uppercut', range: 110, dmg: 32, startup: 13, active: 8, recovery: 26, hitstun: 28, blockstun: 20, push: 9, launch: true },
    throwDmg: 14,
  },
];

export function fighterById(id) {
  return FIGHTERS.find((f) => f.id === id) || FIGHTERS[0];
}

// Move reach tiers, for the AI and the select screen: short / mid / long.
export function reachTier(f) {
  const r = Math.max(f.light.range, f.heavy.range);
  return r < 70 ? 'short' : r < 100 ? 'mid' : 'long';
}
