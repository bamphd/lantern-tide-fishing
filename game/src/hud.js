// Interface: panels that stay out of the water. The top bar counts the
// catch and the day's worth at all times; the logbook and shop are full
// overlays; the tension meter is the fight, drawn big enough to read
// from across the room.

import { DAY, GEAR, RARITY, SPECIES, VIEW, nightPhase } from './config.js';
import { dayFrac } from './state.js';
import { safeZone } from './fight.js';
import { drawFish } from './fishart.js';
import { clamp, easeOutBack } from './random.js';

export function panel(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,30,' + (alpha === undefined ? 0.82 : alpha) + ')';
  ctx.strokeStyle = 'rgba(255,196,110,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color, align, weight) {
  ctx.save();
  ctx.font = (weight || 700) + ' ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = color || '#f4ead2';
  ctx.fillText(str, x, y);
  ctx.restore();
}

function coinIcon(ctx, x, y, r) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
  g.addColorStop(0, '#fff3b0');
  g.addColorStop(0.6, '#ffd34d');
  g.addColorStop(1, '#c8912a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5f14';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8a5f14';
  ctx.font = '900 ' + Math.round(r * 1.15) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('◍', x, y + 1);
  ctx.restore();
}

export function drawTopBar(ctx, game) {
  const frac = dayFrac(game);
  const phase = nightPhase(frac);
  // left: title + night clock
  panel(ctx, 18, 16, 342, 86);
  text(ctx, 'LANTERN TIDE', 38, 42, 30, '#ffd98a', 'left', 900);
  const shortPhase = { 'DUSK': 'DUSK', 'LANTERN HOUR': 'LANTERN', 'DEEP NIGHT': 'DEEP NIGHT', 'LAST LIGHT': 'LAST LIGHT' }[phase.name];
  text(ctx, 'Night ' + game.day + ' · ' + shortPhase, 38, 74, 18, '#bcd6f2');
  // clock track
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(246, 66, 94, 12, 6);
  ctx.fill();
  const cg = ctx.createLinearGradient(246, 0, 340, 0);
  cg.addColorStop(0, '#ff9a5a');
  cg.addColorStop(0.55, '#c792ff');
  cg.addColorStop(1, '#6fc3ff');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.roundRect(246, 66, Math.max(10, 94 * frac), 12, 6);
  ctx.fill();
  // moon marker on the clock
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(246 + 94 * frac, 72, 8, 0, Math.PI * 2);
  ctx.fill();

  // centre: the catch, counted, impossible to miss
  panel(ctx, 452, 16, 376, 86);
  text(ctx, 'CATCHES TONIGHT', 640, 38, 17, '#9fd8c9', 'center', 800);
  text(ctx, String(game.dayCatches), 566, 76, 44, '#ffffff', 'center', 900);
  text(ctx, 'fish', 612, 80, 20, '#bcd6f2', 'left');
  coinIcon(ctx, 688, 74, 15);
  text(ctx, String(game.purse), 712, 76, 36, '#ffd34d', 'left', 900);

  // right: what the day was worth, against the target
  panel(ctx, 920, 16, 342, 86);
  text(ctx, "THE NIGHT'S WORTH", 940, 38, 17, '#9fd8c9', 'left', 800);
  coinIcon(ctx, 956, 72, 14);
  text(ctx, game.dayCoins + ' / ' + DAY.targetCoins, 980, 74, 30,
    game.dayCoins >= DAY.targetCoins ? '#8dff9a' : '#ffffff', 'left', 900);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(1112, 64, 132, 14, 7);
  ctx.fill();
  ctx.fillStyle = game.dayCoins >= DAY.targetCoins ? '#8dff9a' : '#ffd34d';
  ctx.beginPath();
  ctx.roundRect(1112, 64,
    Math.max(8, 132 * clamp(game.dayCoins / DAY.targetCoins, 0, 1)), 14, 7);
  ctx.fill();
}

export function drawPrompt(ctx, game) {
  const prompts = {
    aim: ['Aim with ↑ ↓ or mouse — HOLD SPACE to charge the cast',
      'Farther water, heavier fish. TAB logbook · B shop · M mute'],
    charge: ['RELEASE to cast!', ''],
    cast: ['…', ''],
    wait: ['Watch the bobber. Nibbles lie — strike only on the plunge!',
      'SPACE / CLICK strikes. Too soon spooks it.'],
    bite: ['STRIKE! SPACE!', ''],
    fight: [game.fight && game.fight.surging
      ? 'IT SURGES — EASE OFF!' : 'HOLD SPACE to reel — keep tension in the GREEN',
      'Red snaps the line · slack slips the hook'],
    caught: ['SPACE to cast again', 'TAB logbook · B shop'],
    title: ['', ''],
    dayend: ['', ''],
  };
  const p = prompts[game.phase] || ['', ''];
  if (!p[0]) return;
  const urgent = game.phase === 'bite' ||
    (game.phase === 'fight' && game.fight && game.fight.surging);
  panel(ctx, 290, VIEW.h - 74, 700, p[1] ? 60 : 46, 0.78);
  text(ctx, p[0], 640, VIEW.h - (p[1] ? 56 : 51), urgent ? 30 : 24,
    urgent ? '#ffe45e' : '#f4ead2', 'center', 900);
  if (p[1]) text(ctx, p[1], 640, VIEW.h - 28, 16, '#9fb8d8', 'center', 600);
}

export function drawMessage(ctx, game) {
  if (game.messageT <= 0 || !game.message) return;
  const a = clamp(game.messageT / 0.5, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  panel(ctx, 340, 116, 600, 44, 0.85);
  text(ctx, game.message, 640, 139, 20, '#ffe9b8', 'center', 800);
  ctx.restore();
}

export function drawTensionMeter(ctx, game) {
  const f = game.fight;
  if (!f) return;
  const x = 340, y = VIEW.h - 168, w = 600, h = 34;
  const zone = safeZone(game.gear.line);
  panel(ctx, x - 18, y - 58, w + 36, 118, 0.86);
  text(ctx, f.species.name.toUpperCase() + ' ON THE LINE', x, y - 36, 24,
    RARITY[f.species.rarity].color, 'left', 900);
  text(ctx, f.dist.toFixed(1) + ' m of line out', x + w, y - 36, 22,
    '#ffffff', 'right', 900);
  // track: slack blue, safe green, danger red
  const seg = (from, to, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + w * from / 100, y, w * (to - from) / 100, h);
  };
  seg(0, zone[0], '#2e6b8a');
  seg(zone[0], zone[1], '#37c978');
  seg(zone[1], 90, '#e8a33a');
  seg(90, 100, '#e5484d');
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  text(ctx, 'SLACK', x + 6, y + h / 2, 15, '#dff2ff', 'left', 900);
  text(ctx, 'SAFE', x + w * (zone[0] + zone[1]) / 200, y + h / 2, 17,
    '#06281a', 'center', 900);
  text(ctx, 'SNAP!', x + w - 6, y + h / 2, 15, '#ffffff', 'right', 900);
  // needle
  const nx = x + w * f.tension / 100;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0b1020';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nx, y - 12);
  ctx.lineTo(nx - 11, y - 30);
  ctx.lineTo(nx + 11, y - 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(nx - 3, y - 4, 6, h + 8);
  // failure warnings, proportional to how close death is
  if (f.strain > 0.04) {
    text(ctx, 'LINE STRAINING!', x + w / 2, y + h + 22, 22, '#ff6b6b',
      'center', 900);
    ctx.fillStyle = '#e5484d';
    ctx.fillRect(x, y + h + 34, w * clamp(f.strain, 0, 1), 7);
  } else if (f.slack > 0.04) {
    text(ctx, 'HOOK SLIPPING…', x + w / 2, y + h + 22, 22, '#6fc3ff',
      'center', 900);
    ctx.fillStyle = '#6fc3ff';
    ctx.fillRect(x, y + h + 34, w * clamp(f.slack, 0, 1), 7);
  } else {
    text(ctx, f.surging ? 'surging — let it run' : 'calm — reel it in',
      x + w / 2, y + h + 22, 18, '#bcd6f2', 'center', 700);
  }
}

export function drawPowerMeter(ctx, game) {
  if (game.phase !== 'charge' && game.phase !== 'aim') return;
  const x = 56, y = 250, w = 30, h = 240;
  panel(ctx, x - 14, y - 52, w + 92, h + 76, 0.8);
  text(ctx, 'CAST', x + w / 2, y - 32, 18, '#ffd98a', 'center', 900);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y, w, h);
  const fill = game.phase === 'charge' ? game.power : 0;
  const g = ctx.createLinearGradient(0, y + h, 0, y);
  g.addColorStop(0, '#37c978');
  g.addColorStop(0.65, '#ffd34d');
  g.addColorStop(1, '#e5484d');
  ctx.fillStyle = g;
  ctx.fillRect(x, y + h * (1 - fill), w, h * fill);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  text(ctx, Math.round(game.angle) + '°', x + w + 12, y + 26, 26,
    '#ffffff', 'left', 900);
  text(ctx, 'angle', x + w + 12, y + 52, 15, '#9fb8d8', 'left', 700);
  if (game.phase === 'charge') {
    text(ctx, Math.round(fill * 100) + '%', x + w + 12, y + h - 18, 26,
      '#ffd34d', 'left', 900);
  }
}

export function drawCatchBanner(ctx, game) {
  const c = game.lastCatch;
  if (!c || game.phase !== 'caught') return;
  const pop = easeOutBack(clamp(game.bannerT / 0.45, 0, 1));
  const w = 620, h = 330;
  const x = (VIEW.w - w) / 2, y = 150;
  ctx.save();
  ctx.translate(VIEW.w / 2, y + h / 2);
  ctx.scale(pop, pop);
  ctx.translate(-VIEW.w / 2, -(y + h / 2));
  panel(ctx, x, y, w, h, 0.93);
  const rarity = RARITY[c.species.rarity];
  ctx.strokeStyle = rarity.color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.stroke();
  text(ctx, 'CAUGHT!', VIEW.w / 2, y + 44, 46, '#ffe45e', 'center', 900);
  drawFish(ctx, c.species, VIEW.w / 2, y + 138, 86, false,
    game.t * 7, 1);
  text(ctx, c.species.name, VIEW.w / 2, y + 222, 38, '#ffffff', 'center', 900);
  text(ctx, rarity.name + '  ·  ' + c.kg.toFixed(2) + ' kg' +
    (c.grade === 'perfect' ? '  ·  PERFECT HOOK +25%' : ''),
    VIEW.w / 2, y + 258, 21, rarity.color, 'center', 800);
  coinIcon(ctx, VIEW.w / 2 - 196, y + 298, 15);
  text(ctx, '+' + c.coins + ' coins · catch #' + game.dayCatches +
    ' · night worth ' + game.dayCoins,
    VIEW.w / 2 - 172, y + 300, 22, '#ffd34d', 'left', 900);
  ctx.restore();
}

export function drawLogbook(ctx, game) {
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 90, 70, 1100, 580, 0.95);
  text(ctx, 'LOGBOOK — WHAT THE NIGHT WAS WORTH', 640, 112, 34,
    '#ffd98a', 'center', 900);
  text(ctx, game.dayCatches + ' catches · ' + game.dayCoins +
    ' coins earned · target ' + DAY.targetCoins + ' · purse ' + game.purse +
    ' · best fish ' + game.bestKg.toFixed(2) + ' kg',
    640, 150, 21, '#bcd6f2', 'center', 800);
  const cols = 5, cw = 208, ch = 196, x0 = 124, y0 = 182;
  SPECIES.forEach((sp, i) => {
    const cx = x0 + (i % cols) * cw;
    const cy = y0 + Math.floor(i / cols) * ch;
    const entry = game.log[sp.id];
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = entry ? RARITY[sp.rarity].color : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw - 14, ch - 14, 12);
    ctx.fill();
    ctx.stroke();
    if (entry) {
      drawFish(ctx, sp, cx + (cw - 14) / 2, cy + 62, 52, false, game.t * 4 + i, 1);
      text(ctx, sp.name, cx + (cw - 14) / 2, cy + 122, 20, '#ffffff',
        'center', 900);
      text(ctx, RARITY[sp.rarity].name, cx + (cw - 14) / 2, cy + 146, 15,
        RARITY[sp.rarity].color, 'center', 800);
      text(ctx, '× ' + entry.count + ' · best ' + entry.bestKg.toFixed(2) + ' kg',
        cx + (cw - 14) / 2, cy + 168, 16, '#ffd34d', 'center', 800);
    } else {
      ctx.save();
      ctx.globalAlpha = 0.4;
      drawFish(ctx, sp, cx + (cw - 14) / 2, cy + 62, 52, false, 1, 0.5);
      ctx.restore();
      text(ctx, '???', cx + (cw - 14) / 2, cy + 122, 24, '#8fa8c8',
        'center', 900);
      text(ctx, RARITY[sp.rarity].name + ' · ' + sp.zones.join(' / '),
        cx + (cw - 14) / 2, cy + 150, 14, '#8fa8c8', 'center', 700);
    }
  });
  text(ctx, 'TAB or ESC to close', 640, 626, 18, '#9fb8d8', 'center', 700);
}

export function drawShop(ctx, game) {
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 190, 70, 900, 580, 0.95);
  text(ctx, 'PIER SHOP — GEAR THAT CHANGES THE CAST', 640, 112, 32,
    '#ffd98a', 'center', 900);
  coinIcon(ctx, 520, 150, 15);
  text(ctx, 'purse ' + game.purse + ' coins · night worth ' + game.dayCoins +
    ' / ' + DAY.targetCoins, 544, 152, 21, '#ffd34d', 'left', 900);
  text(ctx, 'Hunt board: Deep Channel + Ember Moth → Old Ember · Aurora Lantern gathers the glow',
    640, 180, 16, '#9fd8c9', 'center', 700);
  GEAR.forEach((item, i) => {
    const y = 196 + i * 104;
    const tier = game.gear[item.id];
    const selected = game.shopCursor === i;
    ctx.fillStyle = selected ? 'rgba(255,196,110,0.14)' : 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = selected ? '#ffc46e' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(240, y, 800, 92, 12);
    ctx.fill();
    ctx.stroke();
    text(ctx, (i + 1) + '  ' + item.name, 268, y + 30, 24, '#9fd8c9',
      'left', 900);
    text(ctx, item.tiers[tier].name, 268, y + 64, 22, '#ffffff', 'left', 800);
    // tier pips
    for (let t = 0; t < 3; t++) {
      ctx.fillStyle = t <= tier ? '#ffd34d' : 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.arc(520 + t * 26, y + 34, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    if (tier < 2) {
      const next = item.tiers[tier + 1];
      const afford = game.purse >= next.price;
      text(ctx, '→ ' + next.name, 620, y + 30, 22,
        afford ? '#8dff9a' : '#8fa8c8', 'left', 900);
      text(ctx, next.note, 620, y + 58, 17, '#bcd6f2', 'left', 700);
      coinIcon(ctx, 946, y + 46, 14);
      text(ctx, String(next.price), 968, y + 48, 26,
        afford ? '#ffd34d' : '#e5484d', 'left', 900);
    } else {
      text(ctx, 'TOP TIER — ' + item.tiers[tier].note, 620, y + 46, 20,
        '#ffe45e', 'left', 900);
    }
  });
  text(ctx, '↑ ↓ choose · ENTER or 1–4 buy · B or ESC close',
    640, 626, 18, '#9fb8d8', 'center', 700);
}

export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(4,8,20,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, 'LANTERN TIDE', 640, 168, 92, '#ffd98a', 'center', 900);
  text(ctx, 'one pier · one night · every catch counted', 640, 228, 27,
    '#cfeeff', 'center', 800);
  panel(ctx, 390, 268, 500, 252, 0.9);
  const lines = [
    ['1  CAST', 'aim, hold SPACE, release — distance picks the water'],
    ['2  READ', 'nibbles lie; strike when the bobber plunges'],
    ['3  FIGHT', 'reel in the green, ease off when it surges'],
    ['4  LOG & SPEND', 'every fish logged; coins buy better gear'],
  ];
  lines.forEach((line, i) => {
    text(ctx, line[0], 430, 308 + i * 52, 23, '#9fd8c9', 'left', 900);
    text(ctx, line[1], 430, 334 + i * 52, 17, '#e8eef8', 'left', 600);
  });
  const pulse = 0.75 + Math.sin(game.t * 4) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS SPACE OR CLICK TO FISH', 640, 578, 32, '#ffe45e',
    'center', 900);
  ctx.restore();
  text(ctx, 'keyboard + mouse · TAB logbook · B shop · M mute',
    640, 622, 18, '#9fb8d8', 'center', 700);
}

export function drawDayEnd(ctx, game) {
  ctx.fillStyle = 'rgba(4,8,20,0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 340, 130, 600, 430, 0.95);
  text(ctx, 'THE LANTERNS DIM', 640, 188, 44, '#ffd98a', 'center', 900);
  text(ctx, 'Night ' + game.day + ' is done. Here is what it was worth:',
    640, 232, 20, '#bcd6f2', 'center', 700);
  const met = game.dayCoins >= DAY.targetCoins;
  text(ctx, game.dayCatches + ' catches', 640, 292, 36, '#ffffff',
    'center', 900);
  coinIcon(ctx, 500, 348, 17);
  text(ctx, game.dayCoins + ' coins earned' +
    (met ? ' — TARGET MET!' : ' of ' + DAY.targetCoins + ' target'),
    528, 350, 30, met ? '#8dff9a' : '#ffd34d', 'left', 900);
  text(ctx, 'best fish ' + game.bestKg.toFixed(2) + ' kg · purse ' +
    game.purse + ' coins', 640, 398, 21, '#e8eef8', 'center', 800);
  if (game.recent.length) {
    text(ctx, 'last fish: ' + game.recent[0].species.name + ' · ' +
      game.recent[0].kg.toFixed(2) + ' kg · +' + game.recent[0].coins,
      640, 438, 19, '#9fd8c9', 'center', 700);
  }
  text(ctx, 'ENTER — fish another night (gear & logbook kept)',
    640, 508, 22, '#ffe45e', 'center', 900);
}
