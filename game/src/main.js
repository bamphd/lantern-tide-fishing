// Lantern Tide entry point: fixed-step simulation, canvas render,
// letterboxed to any desktop window. ?seed=N replays a night;
// ?shot=cover|cast|catch|shop freezes a screenshot scene.

import { VIEW } from './config.js';
import { createGame, updateGame } from './state.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const game = createGame(seed);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

const input = createInput(game, canvas);

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.style.width = Math.floor(VIEW.w * scale) + 'px';
  canvas.style.height = Math.floor(VIEW.h * scale) + 'px';
  canvas.style.left = Math.floor((innerWidth - VIEW.w * scale) / 2) + 'px';
  canvas.style.top = Math.floor((innerHeight - VIEW.h * scale) / 2) + 'px';
  canvas.style.position = 'fixed';
}
addEventListener('resize', fitCanvas);
fitCanvas();

// Fixed 120 Hz simulation steps; hit-stop briefly slows time on the
// moments that should land — the perfect hook and the catch.
const STEP = 1 / 120;
let last = performance.now();
let acc = 0;
let statusT = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (shot) {
    render(ctx, game);
    return;
  }
  if (game.hitstop > 0) {
    game.hitstop -= dt;
    dt *= 0.12;
  }
  if (!input.paused) {
    acc += dt;
    while (acc >= STEP) {
      updateGame(game, STEP, input);
      acc -= STEP;
    }
  }
  render(ctx, game);
  statusT -= dt;
  if (statusT <= 0) {
    statusT = 1;
    status.textContent = 'Lantern Tide, ' + game.phase + '. ' +
      game.dayCatches + ' catches tonight, night worth ' +
      game.dayCoins + ' coins.';
  }
}
requestAnimationFrame(frame);
