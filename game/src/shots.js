// Screenshot scenes: ?shot=cover|cast|catch|shop freezes a real game
// state at a fixed animation time, so the four screenshots are honest
// renders of the game's own code and identical on every machine.
// The cover shows all five things a fishing game must show at once:
// water, a line, a fish on the end of it, a catch counted, and a log
// of what the night was worth.

import { SPECIES, VIEW, speciesById, zoneAt } from './config.js';
import { createFight } from './fight.js';
import { mulberry32 } from './random.js';

function seedLog(game, entries) {
  for (const [id, count, best] of entries) {
    game.log[id] = { count, bestKg: best };
  }
}

function seedNight(game) {
  game.dayT = 168; // lantern hour sliding into deep night
  game.dayCatches = 7;
  game.totalCatches = 7;
  game.dayCoins = 148;
  game.purse = 173;
  game.bestKg = 3.84;
  game.gear = { rod: 1, line: 1, bait: 1, lantern: 1 };
  seedLog(game, [
    ['cinder', 2, 0.42], ['gloam', 2, 1.18], ['moonstripe', 1, 2.31],
    ['velvet', 1, 1.74], ['copperfin', 1, 3.84],
  ]);
  game.recent = [
    { species: speciesById('copperfin'), kg: 3.84, coins: 41, zone: 'LANTERN GLOW' },
    { species: speciesById('moonstripe'), kg: 2.31, coins: 19, zone: 'DEEP CHANNEL' },
    { species: speciesById('gloam'), kg: 1.18, coins: 8, zone: 'SHALLOWS' },
  ];
}

export function applyShot(game, name) {
  seedNight(game);
  game.t = 12.4;
  if (name === 'cover') {
    // Mid-fight: a Starback Trout leaping on the line in the deep
    // channel, tension needle in the green, counter and worth up top.
    const species = speciesById('starback');
    game.phase = 'fight';
    game.zone = zoneAt(1010);
    game.bobber = { x: 1010, y: VIEW.waterY + 3, vx: 0, vy: 0 };
    game.fight = createFight(mulberry32(77), species, 1010, 'perfect');
    game.fight.dist = 17.5;
    game.fight.tension = 57;
    game.fight.surging = true;
    game.fight.surgePower = 0.8;
    game.fight.jumpT = 0.34;
    game.message = 'PERFECT HOOK — now keep it in the green!';
    game.messageT = 3;
  } else if (name === 'cast') {
    // Charging a cast at the deep channel: trajectory, zone label,
    // power meter and the whole lit pier.
    game.phase = 'charge';
    game.angle = 44;
    game.power = 0.6;
    game.dayT = 62;
  } else if (name === 'catch') {
    // The banner: a rare fish landed, weighed, priced and counted.
    game.phase = 'caught';
    game.bannerT = 0.9;
    game.dayCatches = 8;
    game.dayCoins = 196;
    game.purse = 221;
    game.log.starback = { count: 1, bestKg: 4.12 };
    game.lastCatch = {
      species: speciesById('starback'), kg: 4.12, coins: 48, grade: 'perfect',
    };
    game.recent.unshift({
      species: speciesById('starback'), kg: 4.12, coins: 48,
      zone: 'DEEP CHANNEL',
    });
  } else if (name === 'shop') {
    game.phase = 'aim';
    game.overlay = 'shop';
    game.shopCursor = 0;
  } else if (name === 'log') {
    game.phase = 'aim';
    game.overlay = 'log';
  } else if (name === 'bite') {
    game.phase = 'bite';
    game.zone = zoneAt(820);
    game.bobber = { x: 820, y: VIEW.waterY + 3, vx: 0, vy: 0 };
    game.waiting = {
      species: speciesById('copperfin'), biteIn: 0, nibbleIn: 0,
      nibblesLeft: 0, shadowX: 820, dip: 1,
    };
  }
  return game;
}

export const SHOT_NAMES = ['cover', 'cast', 'catch', 'shop'];
export { SPECIES };
