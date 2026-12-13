// Lantern Tide state machine: title -> aim -> charge -> cast -> wait ->
// bite -> fight -> caught, with the logbook and shop as overlays.
// One seeded rng drives the whole night; particles and ripples are
// pure feedback and never touch the simulation.

import { DAY, GEAR, SPECIES, VIEW, ZONE_ODDS, nightPhase, speciesById, zoneAt }
  from './config.js';
import { clamp, mulberry32, rngRange, rngWeighted } from './random.js';
import { ROD_TIP, createFight, fishFightPos, updateFight } from './fight.js';
import { sfx } from './audio.js';

export const ROD_MULT = [1, 1.25, 1.55];
const BITE_WAIT = { shallows: [1.6, 3.4], glow: [2.6, 5.2], deep: [4.2, 7.5] };
const HOOK_WINDOW = { common: 0.85, uncommon: 0.78, rare: 0.7, epic: 0.62, legendary: 0.54 };
// Night deepens, odds deepen with it: [common..legendary] multipliers.
const TIME_MULT = [
  [1.25, 1.1, 1, 0.7, 0.4],   // dusk
  [1, 1.05, 1.15, 1.25, 1.2], // lantern hour
  [0.85, 1, 1.2, 1.5, 2.1],   // deep night
  [0.9, 1.1, 1.3, 1.35, 1.6], // last light
];
const BAIT_MULT = [
  [1, 1, 1, 1, 1],
  [0.85, 1.1, 1.7, 2.4, 3.2],
  [0.65, 1, 2.1, 3.8, 6.5],
];
const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export function createGame(seed) {
  const game = {
    seed,
    rng: mulberry32(seed),
    phase: 'title',
    overlay: null,           // null | 'log' | 'shop'
    t: 0,                    // animation clock
    dayT: 0,                 // seconds into the night
    day: 1,
    purse: 60,
    dayCoins: 0,
    dayCatches: 0,
    totalCatches: 0,
    gear: { rod: 0, line: 0, bait: 0, lantern: 0 },
    log: {},                 // speciesId -> { count, bestKg }
    recent: [],              // last catches, newest first
    angle: 42,               // cast angle, degrees
    power: 0,
    chargeDir: 1,
    bobber: null,
    zone: null,
    waiting: null,           // { species, biteIn, nibbleIn, shadowX }
    biteT: 0,
    biteWindow: 0.8,
    fight: null,
    hookGrade: null,
    lastCatch: null,
    message: '',
    messageT: 0,
    bannerT: 0,
    trauma: 0,               // screen shake, decays
    hitstop: 0,
    particles: [],
    ripples: [],
    floaters: [],
    ambientFish: [],
    shopCursor: 0,
    castCount: 0,
    bestKg: 0,
  };
  for (let i = 0; i < 7; i++) {
    game.ambientFish.push({
      species: SPECIES[i % SPECIES.length],
      x: 420 + i * 118, y: VIEW.waterY + 52 + (i % 3) * 62,
      dir: i % 2 ? -1 : 1, speed: 9 + (i % 4) * 4, size: 17 + (i % 3) * 6,
      wiggle: i * 1.7,
    });
  }
  return game;
}

export function dayFrac(game) {
  return clamp(game.dayT / DAY.seconds, 0, 1);
}

export function say(game, text, seconds) {
  game.message = text;
  game.messageT = seconds || 2.6;
}

function splash(game, x, y, big) {
  const n = big ? 42 : 20;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (game.rng() - 0.5) * 1.7;
    const sp = (big ? 190 : 120) * (0.35 + game.rng() * 0.85);
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.55 + game.rng() * 0.4, t: 0,
      size: 1.6 + game.rng() * 2.6, color: '#cfeeff',
    });
  }
  game.ripples.push({ x, y: VIEW.waterY + 4, r: 6, t: 0, life: 1.5 });
  game.ripples.push({ x, y: VIEW.waterY + 4, r: 2, t: -0.22, life: 1.5 });
}

function sparkle(game, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = game.rng() * Math.PI * 2;
    const sp = 30 + game.rng() * 110;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: 0.7 + game.rng() * 0.6, t: 0,
      size: 1.8 + game.rng() * 2.4, color,
    });
  }
}

function floater(game, x, y, text, color, size) {
  game.floaters.push({ x, y, text, color, size: size || 26, t: 0, life: 1.7 });
}

// Pick the fish that will bite: zone odds bent by bait and the hour.
export function rollSpecies(game, zone) {
  const phaseIdx = DAY.phases.indexOf(nightPhase(dayFrac(game)));
  const pairs = ZONE_ODDS[zone.id].map(([rarity, w], i) => [
    rarity, w * TIME_MULT[phaseIdx][i] * BAIT_MULT[game.gear.bait][i],
  ]);
  const rarity = rngWeighted(game.rng, pairs);
  const pool = SPECIES.filter(
    (s) => s.rarity === rarity && s.zones.includes(zone.id));
  const fallback = SPECIES.filter((s) => s.zones.includes(zone.id));
  const list = pool.length ? pool : fallback;
  return list[Math.floor(game.rng() * list.length)];
}

export function startCharge(game) {
  if (game.phase !== 'aim' || game.overlay) return;
  game.phase = 'charge';
  game.power = 0;
  game.chargeDir = 1;
}

export function releaseCast(game) {
  if (game.phase !== 'charge') return;
  const rad = game.angle * Math.PI / 180;
  const speed = (330 + game.power * 470) * ROD_MULT[game.gear.rod];
  game.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y,
    vx: Math.cos(rad) * speed, vy: -Math.sin(rad) * speed,
  };
  game.phase = 'cast';
  game.castCount++;
  sfx.cast();
}

function landBobber(game) {
  const b = game.bobber;
  b.y = VIEW.waterY + 3;
  game.zone = zoneAt(b.x);
  const species = rollSpecies(game, game.zone);
  const wait = BITE_WAIT[game.zone.id];
  let biteIn = rngRange(game.rng, wait[0], wait[1]);
  biteIn *= [1, 0.88, 0.76][game.gear.lantern]; // lantern draws them in
  game.waiting = {
    species, biteIn,
    nibbleIn: biteIn * rngRange(game.rng, 0.35, 0.6),
    nibblesLeft: 1 + Math.floor(game.rng() * 3),
    shadowX: b.x + (game.rng() > 0.5 ? 260 : -240),
    dip: 0,
  };
  game.phase = 'wait';
  splash(game, b.x, VIEW.waterY, false);
  sfx.splash(false);
  say(game, game.zone.name + ' · ' + game.zone.depth + ' — ' +
    game.zone.label, 2.2);
}

function startBite(game) {
  game.phase = 'bite';
  game.biteT = 0;
  game.biteWindow = HOOK_WINDOW[game.waiting.species.rarity] +
    game.gear.lantern * 0.14;
  game.waiting.dip = 1;
  splash(game, game.bobber.x, VIEW.waterY, true);
  sfx.bite();
  game.trauma = Math.min(1, game.trauma + 0.35);
}

export function strike(game) {
  // One button, three meanings: strike at the bite, or scare the fish.
  if (game.phase === 'wait') {
    game.waiting.biteIn += rngRange(game.rng, 1.6, 2.8);
    game.waiting.shadowX += game.waiting.shadowX > game.bobber.x ? 180 : -180;
    say(game, 'Too soon — you spooked it. Wait for the plunge.', 2.4);
    sfx.escape();
    return;
  }
  if (game.phase !== 'bite') return;
  const r = game.biteT;
  game.hookGrade = r < 0.26 ? 'perfect' : r < 0.52 ? 'good' : 'late';
  const species = game.waiting.species;
  game.fight = createFight(game.rng, species, game.bobber.x, game.hookGrade);
  game.waiting = null;
  game.phase = 'fight';
  splash(game, game.bobber.x, VIEW.waterY, true);
  sfx.splash(true);
  if (game.hookGrade === 'perfect') {
    sfx.hookPerfect();
    floater(game, game.bobber.x, VIEW.waterY - 70, 'PERFECT HOOK!', '#ffe45e', 34);
    game.hitstop = 0.07;
  } else {
    floater(game, game.bobber.x, VIEW.waterY - 70,
      game.hookGrade === 'good' ? 'HOOKED!' : 'LATE — IT FIGHTS HARD',
      '#cfeeff', 28);
  }
  game.trauma = Math.min(1, game.trauma + 0.3);
}

function landCatch(game) {
  const species = game.fight.species;
  const kg = rngRange(game.rng, species.kg[0], species.kg[1]);
  const mid = (species.kg[0] + species.kg[1]) / 2;
  const bonus = game.hookGrade === 'perfect' ? 1.25 : 1;
  const coins = Math.max(1, Math.round(species.coins * (kg / mid) * bonus));
  game.purse += coins;
  game.dayCoins += coins;
  game.dayCatches++;
  game.totalCatches++;
  game.bestKg = Math.max(game.bestKg, kg);
  const entry = game.log[species.id] || { count: 0, bestKg: 0 };
  entry.count++;
  entry.bestKg = Math.max(entry.bestKg, kg);
  game.log[species.id] = entry;
  game.recent.unshift({ species, kg, coins, zone: game.zone.name });
  game.recent = game.recent.slice(0, 6);
  game.lastCatch = { species, kg, coins, grade: game.hookGrade };
  game.fight = null;
  game.bobber = null;
  game.phase = 'caught';
  game.bannerT = 0;
  game.hitstop = 0.09;
  game.trauma = Math.min(1, game.trauma + 0.45);
  splash(game, 392, VIEW.waterY, true);
  sparkle(game, 470, 300, '#ffe45e', 26);
  sfx.catchFanfare(species.rarity);
  sfx.coin();
}

function loseFish(game, why) {
  const name = game.fight ? game.fight.species.name : 'It';
  game.fight = null;
  game.waiting = null;
  game.bobber = null;
  game.phase = 'aim';
  if (why === 'snapped') {
    say(game, 'SNAP! The ' + name + ' took your line. Ease off in the red.', 3.2);
    sfx.snap();
    game.trauma = Math.min(1, game.trauma + 0.6);
  } else if (why === 'slipped') {
    say(game, 'The hook slipped — too much slack. Keep some tension on.', 3.2);
    sfx.escape();
  } else {
    say(game, 'It stole the bait and vanished. Strike on the plunge!', 3);
    sfx.escape();
  }
}

export function buyGear(game, index) {
  const item = GEAR[index];
  const tier = game.gear[item.id];
  if (tier >= 2) { say(game, item.name + ' is already top tier.', 2); sfx.denied(); return false; }
  const next = item.tiers[tier + 1];
  if (game.purse < next.price) {
    say(game, 'Need ' + next.price + ' coins for ' + next.name + '.', 2.4);
    sfx.denied();
    return false;
  }
  game.purse -= next.price;
  game.gear[item.id] = tier + 1;
  say(game, next.name + ' fitted — ' + next.note + '.', 2.8);
  sfx.buy();
  sparkle(game, 640, 300, '#6fc3ff', 18);
  return true;
}

export function nextDay(game) {
  game.day++;
  game.dayT = 0;
  game.dayCoins = 0;
  game.dayCatches = 0;
  game.phase = 'aim';
  game.overlay = null;
  say(game, 'Night ' + game.day + ' — the lanterns are lit again.', 3);
}

export function updateGame(game, dt, input) {
  game.t += dt;
  if (game.messageT > 0) game.messageT -= dt;
  game.trauma = Math.max(0, game.trauma - dt * 2.4);
  updateFx(game, dt);
  updateAmbient(game, dt);
  if (game.overlay || game.phase === 'title' || game.phase === 'dayend') return;

  if (game.phase !== 'caught') game.dayT += dt;
  if (game.dayT >= DAY.seconds && game.phase !== 'fight') {
    game.phase = 'dayend';
    game.bobber = null;
    game.waiting = null;
    return;
  }

  if (game.phase === 'aim') {
    if (input.up) game.angle = clamp(game.angle + 55 * dt, 14, 72);
    if (input.down) game.angle = clamp(game.angle - 55 * dt, 14, 72);
    if (input.mouseAngle !== null && input.mouseAngle !== undefined) {
      game.angle = clamp(input.mouseAngle, 14, 72);
    }
  } else if (game.phase === 'charge') {
    game.power += game.chargeDir * dt / 1.15;
    if (game.power >= 1) { game.power = 1; game.chargeDir = -1; }
    if (game.power <= 0) { game.power = 0; game.chargeDir = 1; }
    if (Math.floor(game.t * 14) !== Math.floor((game.t - dt) * 14)) {
      sfx.castCharge(game.power);
    }
  } else if (game.phase === 'cast') {
    const b = game.bobber;
    b.vy += 900 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= VIEW.waterY + 3 && b.vy > 0) landBobber(game);
    if (b.x > VIEW.w - 24) { b.x = VIEW.w - 24; landBobber(game); }
  } else if (game.phase === 'wait') {
    const w = game.waiting;
    w.biteIn -= dt;
    w.dip = Math.max(0, w.dip - dt * 3);
    const target = game.bobber.x;
    w.shadowX += clamp(target - w.shadowX, -1, 1) *
      Math.min(Math.abs(target - w.shadowX), dt * 46);
    if (w.nibblesLeft > 0) {
      w.nibbleIn -= dt;
      if (w.nibbleIn <= 0) {
        w.nibblesLeft--;
        w.nibbleIn = rngRange(game.rng, 0.4, 0.9);
        w.dip = 0.45;
        game.ripples.push({ x: game.bobber.x, y: VIEW.waterY + 4, r: 3, t: 0, life: 1.1 });
        sfx.nibble();
      }
    }
    if (w.biteIn <= 0) startBite(game);
  } else if (game.phase === 'bite') {
    game.biteT += dt;
    if (game.biteT > game.biteWindow) loseFish(game, 'stolen');
  } else if (game.phase === 'fight') {
    const result = updateFight(game.fight, dt, input.reeling,
      game.gear.line, game.rng);
    const pos = fishFightPos(game.fight, VIEW.waterY, game.t);
    if (input.reeling) {
      game.fight.reelClickT -= dt;
      if (game.fight.reelClickT <= 0) {
        game.fight.reelClickT = 0.09;
        sfx.reelClick();
      }
    }
    if (game.fight.tension > 90 && Math.floor(game.t * 6) !==
        Math.floor((game.t - dt) * 6)) sfx.strain();
    if (pos.leaping && game.rng() < dt * 22) {
      splash(game, pos.x, VIEW.waterY, false);
    }
    if (result === 'caught') landCatch(game);
    else if (result !== 'fighting') loseFish(game, result);
  } else if (game.phase === 'caught') {
    game.bannerT += dt;
    if (game.bannerT > 4.2) game.phase = 'aim';
  }
}

function updateFx(game, dt) {
  for (const p of game.particles) {
    p.t += dt;
    p.vy += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  game.particles = game.particles.filter((p) => p.t < p.life);
  for (const r of game.ripples) {
    r.t += dt;
    if (r.t > 0) r.r += dt * 46;
  }
  game.ripples = game.ripples.filter((r) => r.t < r.life);
  for (const f of game.floaters) {
    f.t += dt;
    f.y -= dt * 34;
  }
  game.floaters = game.floaters.filter((f) => f.t < f.life);
}

function updateAmbient(game, dt) {
  for (const f of game.ambientFish) {
    f.x += f.dir * f.speed * dt;
    f.wiggle += dt * 5;
    if (f.x > VIEW.w - 60) f.dir = -1;
    if (f.x < 380) f.dir = 1;
  }
}
