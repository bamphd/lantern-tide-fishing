// Keyboard + mouse, one button at the heart of it: SPACE (or click)
// charges the cast, strikes at the bite and reels the fight.
// TAB opens the logbook, B the shop, M mutes, P pauses the night.

import { ROD_TIP } from './fight.js';
import { GEAR } from './config.js';
import {
  buyGear, nextDay, releaseCast, startCharge, strike,
} from './state.js';
import { audioInit, audioToggleMute } from './audio.js';

export function createInput(game, canvas) {
  const input = {
    up: false, down: false, reeling: false, mouseAngle: null, paused: false,
  };
  let held = false;

  function press() {
    audioInit();
    if (held) return;
    held = true;
    if (game.overlay) return;
    if (game.phase === 'title') { game.phase = 'aim'; return; }
    if (game.phase === 'dayend') { nextDay(game); return; }
    if (game.phase === 'aim') startCharge(game);
    else if (game.phase === 'wait' || game.phase === 'bite') strike(game);
    else if (game.phase === 'caught') game.phase = 'aim';
    input.reeling = true;
  }

  function release() {
    held = false;
    input.reeling = false;
    if (game.phase === 'charge') releaseCast(game);
  }

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'arrowup' || key === 'arrowdown' ||
        key === 'tab') e.preventDefault();
    if (e.repeat) return;
    if (key === 'arrowup' || key === 'w') {
      input.up = true;
      if (game.overlay === 'shop') {
        game.shopCursor = (game.shopCursor + GEAR.length - 1) % GEAR.length;
      }
    } else if (key === 'arrowdown' || key === 's') {
      input.down = true;
      if (game.overlay === 'shop') {
        game.shopCursor = (game.shopCursor + 1) % GEAR.length;
      }
    } else if (key === ' ') {
      press();
    } else if (key === 'tab' || key === 'l') {
      audioInit();
      game.overlay = game.overlay === 'log' ? null : 'log';
    } else if (key === 'b') {
      audioInit();
      game.overlay = game.overlay === 'shop' ? null : 'shop';
    } else if (key === 'escape') {
      game.overlay = null;
    } else if (key === 'm') {
      audioInit();
      audioToggleMute();
    } else if (key === 'p') {
      input.paused = !input.paused;
    } else if (key === 'enter') {
      audioInit();
      if (game.overlay === 'shop') buyGear(game, game.shopCursor);
      else if (game.phase === 'dayend') nextDay(game);
      else if (game.phase === 'title') game.phase = 'aim';
    } else if (['1', '2', '3', '4'].includes(key) && game.overlay === 'shop') {
      buyGear(game, Number(key) - 1);
    }
  });

  window.addEventListener('keyup', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'arrowup' || key === 'w') input.up = false;
    if (key === 'arrowdown' || key === 's') input.down = false;
    if (key === ' ') release();
  });

  function canvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * 1280,
      y: (e.clientY - rect.top) / rect.height * 720,
    };
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = canvasPos(e);
    if (p.x > ROD_TIP.x + 30) {
      const deg = Math.atan2(ROD_TIP.y - p.y, p.x - ROD_TIP.x) * 180 / Math.PI;
      input.mouseAngle = deg;
    }
  });
  canvas.addEventListener('pointerdown', (e) => {
    audioInit();
    if (game.overlay === 'shop') {
      const p = canvasPos(e);
      for (let i = 0; i < GEAR.length; i++) {
        const y = 196 + i * 104;
        if (p.x >= 240 && p.x <= 1040 && p.y >= y && p.y <= y + 92) {
          game.shopCursor = i;
          buyGear(game, i);
          return;
        }
      }
      return;
    }
    press();
  });
  window.addEventListener('pointerup', release);
  canvas.addEventListener('touchstart', (e) => e.preventDefault(),
    { passive: false });

  return input;
}
