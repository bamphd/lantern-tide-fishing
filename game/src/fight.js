// The fight: a fish on the end of the line, read through tension.
// Hold to reel and tension climbs; ease off and it falls. Keep the
// needle in the green while the fish surges on its own seeded rhythm —
// mashing snaps the line, sleeping lets the hook slip.

import { clamp, rngRange } from './random.js';

export const ROD_TIP = { x: 344, y: 268 };
export const REEL_IN_X = 352; // where a landed fish leaves the water

export function safeZone(lineTier) {
  // Better line, wider green: the upgrade you feel in your thumb.
  return [[38, 72], [32, 78], [26, 84]][lineTier] || [38, 72];
}

export function createFight(rng, species, bobberX, hookGrade) {
  const dist = Math.max(6, (bobberX - REEL_IN_X) / 26); // metres of line out
  return {
    species,
    dist,
    startDist: dist,
    tension: hookGrade === 'perfect' ? 52 : hookGrade === 'late' ? 68 : 58,
    strain: 0,        // builds above the red line; full = snap
    slack: 0,         // builds near zero; full = hook slips
    stamina: species.stamina * (hookGrade === 'perfect' ? 0.75 : 1),
    surgeT: rngRange(rng, 0.7, 1.3),
    surging: false,
    surgePower: 0,
    jumpT: 0,
    reelClickT: 0,
    time: 0,
  };
}

// Returns 'fighting' | 'caught' | 'snapped' | 'slipped'.
export function updateFight(fight, dt, reeling, lineTier, rng) {
  const f = fight;
  const sp = f.species;
  f.time += dt;

  // The fish's rhythm: calm, then a surge you must respect.
  f.surgeT -= dt;
  if (f.surgeT <= 0) {
    f.surging = !f.surging;
    f.surgeT = f.surging
      ? rngRange(rng, 0.55, 1.05) * (0.7 + sp.fight * 0.45)
      : rngRange(rng, 0.8, 1.6) / (0.6 + sp.fight * 0.5);
    if (f.surging) f.jumpT = 0.55;
  }
  const surgeTarget = f.surging ? sp.fight : 0;
  f.surgePower += (surgeTarget - f.surgePower) * Math.min(1, dt * 5);
  if (f.jumpT > 0) f.jumpT -= dt;

  // Tension: reeling against a surge is how lines die.
  const reelPush = 30 + sp.fight * 9;
  if (reeling) {
    f.tension += (reelPush + f.surgePower * 34) * dt;
  } else {
    f.tension -= (34 - f.surgePower * 13) * dt;
  }
  f.tension = clamp(f.tension, 0, 100);

  const zone = safeZone(lineTier);
  const inGreen = f.tension >= zone[0] && f.tension <= zone[1];

  // Distance: only green-zone reeling truly gains line. A surging fish
  // takes line back; a tired fish gives it up.
  if (reeling && inGreen) {
    f.dist -= (2.6 + (1 - sp.fight * 0.35)) * dt;
    f.stamina -= dt * 0.16;
  } else if (reeling && f.tension > zone[1]) {
    f.dist -= 0.7 * dt; // winching: slow, and the strain meter knows
  } else {
    f.dist += f.surgePower * 1.15 * dt;
  }
  if (f.stamina <= 0) f.dist -= 3.4 * dt; // spent fish, haul it in
  f.dist = Math.max(0, f.dist);

  // Failure meters forgive a moment, punish a habit.
  if (f.tension > 90) f.strain += dt * (0.55 + (f.tension - 90) / 14);
  else f.strain = Math.max(0, f.strain - dt * 0.5);
  if (f.tension < 13) f.slack += dt * 0.8;
  else f.slack = Math.max(0, f.slack - dt * 0.7);

  if (f.dist <= 0) return 'caught';
  if (f.strain >= 1) return 'snapped';
  if (f.slack >= 1) return 'slipped';
  return 'fighting';
}

export function fishFightPos(fight, waterY, t) {
  // Where the fish shows on screen: out along the line, breaking the
  // surface when it surges, thrashing closer as the line comes in.
  const x = REEL_IN_X + fight.dist * 26;
  const leap = fight.jumpT > 0
    ? Math.sin((0.55 - fight.jumpT) / 0.55 * Math.PI) * 64
    : 0;
  const bob = Math.sin(t * 6 + fight.dist) * 5;
  return { x, y: waterY + 16 - leap + bob, leaping: leap > 18 };
}
