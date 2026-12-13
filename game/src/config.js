// Lantern Tide data: the water, the fish that live in each part of it,
// and the gear that changes what a cast can reach. Original names and
// numbers, tuned so where you cast and when you fish both matter.

export const VIEW = { w: 1280, h: 720, waterY: 438, pierX: 318 };

// Cast distance decides the zone, and the zone decides the fish.
// x0/x1 are where the bobber lands on screen; depth is flavour + odds.
export const ZONES = [
  { id: 'shallows', name: 'SHALLOWS', x0: 360, x1: 640, depth: '2 m',
    tint: 'rgba(64,190,190,0.10)', label: 'small, quick, honest' },
  { id: 'glow', name: 'LANTERN GLOW', x0: 640, x1: 940, depth: '6 m',
    tint: 'rgba(255,176,84,0.10)', label: 'the lanterns feed here' },
  { id: 'deep', name: 'DEEP CHANNEL', x0: 940, x1: 1240, depth: '14 m',
    tint: 'rgba(70,90,220,0.14)', label: 'slow bites, heavy fish' },
];

export function zoneAt(x) {
  for (const z of ZONES) if (x >= z.x0 && x < z.x1) return z;
  return x < ZONES[0].x0 ? ZONES[0] : ZONES[ZONES.length - 1];
}

// Rarity tiers: colour is the language the logbook and banner speak.
export const RARITY = {
  common:    { name: 'COMMON',    color: '#9fd8c9', glow: 0 },
  uncommon:  { name: 'UNCOMMON',  color: '#6fc3ff', glow: 6 },
  rare:      { name: 'RARE',      color: '#c792ff', glow: 12 },
  epic:      { name: 'EPIC',      color: '#ffb054', glow: 18 },
  legendary: { name: 'LEGENDARY', color: '#ffe45e', glow: 26 },
};

// shape drives fishart.js: each species must read at a glance, even as a
// shadow under the surface. fight = surge strength, stamina = fight length.
export const SPECIES = [
  { id: 'cinder', name: 'Cinder Minnow', rarity: 'common', shape: 'minnow',
    body: '#e8845a', belly: '#ffd9a8', fin: '#b34a2e', kg: [0.1, 0.5],
    coins: 4, fight: 0.25, stamina: 0.5, zones: ['shallows', 'glow'] },
  { id: 'gloam', name: 'Gloam Perch', rarity: 'common', shape: 'perch',
    body: '#5a8f7b', belly: '#cfe8d8', fin: '#2e5f4a', kg: [0.4, 1.4],
    coins: 7, fight: 0.4, stamina: 0.7, zones: ['shallows', 'glow'] },
  { id: 'brinebutton', name: 'Brinebutton', rarity: 'common', shape: 'round',
    body: '#d9b45a', belly: '#fff0c0', fin: '#a67c2e', kg: [0.3, 0.9],
    coins: 6, fight: 0.3, stamina: 0.6, zones: ['shallows'] },
  { id: 'moonstripe', name: 'Moonstripe', rarity: 'uncommon', shape: 'sleek',
    body: '#7fb2e8', belly: '#eaf4ff', fin: '#3a6fb3', kg: [0.8, 2.6],
    coins: 14, fight: 0.55, stamina: 0.9, zones: ['glow', 'deep'] },
  { id: 'velvet', name: 'Velvet Eel', rarity: 'uncommon', shape: 'eel',
    body: '#4a3a6b', belly: '#9a86c8', fin: '#2c2145', kg: [0.7, 2.2],
    coins: 16, fight: 0.65, stamina: 1.1, zones: ['glow', 'deep'] },
  { id: 'copperfin', name: 'Copperfin', rarity: 'rare', shape: 'perch',
    body: '#c96a3a', belly: '#ffd2a8', fin: '#8a3d1c', kg: [1.6, 4.2],
    coins: 30, fight: 0.8, stamina: 1.2, zones: ['glow', 'deep'] },
  { id: 'starback', name: 'Starback Trout', rarity: 'rare', shape: 'sleek',
    body: '#2e6b8a', belly: '#bfe8f2', fin: '#17455c', kg: [1.8, 5.0],
    coins: 38, fight: 0.9, stamina: 1.3, zones: ['deep', 'glow'] },
  { id: 'lanternjaw', name: 'Lanternjaw', rarity: 'epic', shape: 'jaw',
    body: '#274b5c', belly: '#7fd8c8', fin: '#122e3a', kg: [3.5, 8.5],
    coins: 75, fight: 1.15, stamina: 1.6, zones: ['deep'] },
  { id: 'auroray', name: 'Aurora Ray', rarity: 'epic', shape: 'ray',
    body: '#5a4a9e', belly: '#c8b8ff', fin: '#372a6b', kg: [4.0, 9.5],
    coins: 90, fight: 1.05, stamina: 1.8, zones: ['deep', 'glow'] },
  { id: 'oldember', name: 'Old Ember', rarity: 'legendary', shape: 'jaw',
    body: '#8a2e1c', belly: '#ffb054', fin: '#571a0e', kg: [9.0, 16.0],
    coins: 220, fight: 1.5, stamina: 2.4, zones: ['deep'] },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Base rarity odds per zone, before bait and time-of-night bonuses.
// Deep water is slow but it is where the money sleeps.
export const ZONE_ODDS = {
  shallows: [['common', 78], ['uncommon', 18], ['rare', 4], ['epic', 0], ['legendary', 0]],
  glow:     [['common', 52], ['uncommon', 30], ['rare', 14], ['epic', 3.6], ['legendary', 0.4]],
  deep:     [['common', 30], ['uncommon', 32], ['rare', 24], ['epic', 11], ['legendary', 3]],
};

// Gear: three tiers each. Every tier changes the cast, the fight or the
// odds in a way the player can feel, not just a bigger number.
export const GEAR = [
  { id: 'rod', name: 'ROD', tiers: [
    { name: 'Bamboo Rod', price: 0, note: 'casts to the glow' },
    { name: 'Ashwood Rod', price: 60, note: '+25% cast power' },
    { name: 'Tideglass Rod', price: 180, note: '+55% cast, softer landing' } ] },
  { id: 'line', name: 'LINE', tiers: [
    { name: 'Twine Line', price: 0, note: 'narrow safe tension' },
    { name: 'Braided Line', price: 50, note: 'wider safe tension' },
    { name: 'Moonwire Line', price: 160, note: 'widest safe tension' } ] },
  { id: 'bait', name: 'BAIT', tiers: [
    { name: 'Bread Crumb', price: 0, note: 'common fish approve' },
    { name: 'Glow Shrimp', price: 45, note: 'rare odds up' },
    { name: 'Ember Moth', price: 150, note: 'epic odds up, Old Ember stirs' } ] },
  { id: 'lantern', name: 'LANTERN', tiers: [
    { name: 'Tin Lantern', price: 0, note: 'short bite window' },
    { name: 'Storm Lantern', price: 40, note: 'longer bite window' },
    { name: 'Aurora Lantern', price: 140, note: 'longest window, fish gather' } ] },
];

export const DAY = {
  seconds: 300,          // one night of fishing, dusk to deep night
  targetCoins: 320,      // what a good night is worth
  phases: [
    { until: 0.25, name: 'DUSK', note: 'shallows feed first' },
    { until: 0.6, name: 'LANTERN HOUR', note: 'the glow is alive' },
    { until: 0.85, name: 'DEEP NIGHT', note: 'heavy fish rise' },
    { until: 1.01, name: 'LAST LIGHT', note: 'one more cast…' },
  ],
};

export function nightPhase(frac) {
  return DAY.phases.find((p) => frac < p.until) || DAY.phases[3];
}
