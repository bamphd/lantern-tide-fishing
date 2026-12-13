// The scene: a lantern-lit pier over deepening water. Sky, hills,
// pier, angler, line and fish are all drawn from code every frame;
// the palette slides from dusk to deep night as the clock runs.

import { VIEW, ZONES, zoneAt } from './config.js';
import { dayFrac, ROD_MULT } from './state.js';
import { ROD_TIP, fishFightPos } from './fight.js';
import { drawFish, drawFishShadow } from './fishart.js';
import { mulberry32, clamp, lerp } from './random.js';
import {
  drawCatchBanner, drawDayEnd, drawLogbook, drawMessage, drawPowerMeter,
  drawPrompt, drawShop, drawTensionMeter, drawTitle, drawTopBar, text,
} from './hud.js';

const stars = (() => {
  const rng = mulberry32(20261213);
  const list = [];
  for (let i = 0; i < 190; i++) {
    list.push({ x: rng() * VIEW.w, y: rng() * 360, r: 0.6 + rng() * 1.7,
      tw: rng() * Math.PI * 2 });
  }
  return list;
})();

function mix(a, b, t) {
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t))];
}
function rgb(c, a) {
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a === undefined ? 1 : a) + ')';
}

function drawSky(ctx, game) {
  const f = dayFrac(game);
  const top = mix([38, 34, 84], [6, 10, 34], f);
  const mid = mix([116, 64, 110], [16, 26, 64], f);
  const low = mix([244, 138, 84], [38, 54, 104], f);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  g.addColorStop(0, rgb(top));
  g.addColorStop(0.62, rgb(mid));
  g.addColorStop(1, rgb(low));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.waterY + 2);
  // stars fade in as dusk dies
  ctx.fillStyle = '#ffffff';
  for (const s of stars) {
    ctx.globalAlpha = (0.25 + 0.75 * f) *
      (0.55 + 0.45 * Math.sin(game.t * 2 + s.tw));
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // moon, high right, with a halo
  const mx = 1092, my = 150;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
  halo.addColorStop(0, 'rgba(255,246,200,0.5)');
  halo.addColorStop(1, 'rgba(255,246,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 140, my - 140, 280, 280);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.arc(mx, my, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,190,140,0.55)';
  for (const c of [[-14, -8, 9], [12, 14, 7], [16, -16, 5], [-4, 20, 6]]) {
    ctx.beginPath();
    ctx.arc(mx + c[0], my + c[1], c[2], 0, Math.PI * 2);
    ctx.fill();
  }
  // far hills + a lighthouse that blinks its slow blink
  ctx.fillStyle = rgb(mix([52, 40, 84], [10, 16, 40], f));
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  ctx.quadraticCurveTo(300, 330, 620, 392);
  ctx.quadraticCurveTo(920, 428, 1280, 372);
  ctx.lineTo(1280, VIEW.waterY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = rgb(mix([34, 28, 62], [7, 12, 30], f));
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  ctx.quadraticCurveTo(420, 386, 820, 420);
  ctx.quadraticCurveTo(1080, 438, 1280, 414);
  ctx.lineTo(1280, VIEW.waterY);
  ctx.closePath();
  ctx.fill();
  const blink = Math.sin(game.t * 0.9) > 0.86;
  ctx.fillStyle = '#141c34';
  ctx.fillRect(1196, 330, 16, 66);
  ctx.fillStyle = blink ? '#ffe9a8' : '#5a6b8a';
  ctx.beginPath();
  ctx.arc(1204, 326, 7, 0, Math.PI * 2);
  ctx.fill();
  if (blink) {
    const beam = ctx.createRadialGradient(1204, 326, 2, 1204, 326, 90);
    beam.addColorStop(0, 'rgba(255,233,168,0.55)');
    beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(1114, 236, 180, 180);
  }
}

function drawWater(ctx, game) {
  const f = dayFrac(game);
  const top = mix([44, 92, 128], [14, 44, 84], f);
  const mid = mix([24, 62, 104], [8, 30, 66], f);
  const deep = mix([10, 32, 66], [3, 14, 40], f);
  const g = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.h);
  g.addColorStop(0, rgb(top));
  g.addColorStop(0.4, rgb(mid));
  g.addColorStop(1, rgb(deep));
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);
  // zone tints + boundaries: where you cast is a choice you can see
  for (const z of ZONES) {
    const zg = ctx.createLinearGradient(z.x0, 0, z.x1, 0);
    zg.addColorStop(0, 'rgba(0,0,0,0)');
    zg.addColorStop(0.5, z.tint);
    zg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = zg;
    ctx.fillRect(z.x0, VIEW.waterY, z.x1 - z.x0, VIEW.h - VIEW.waterY);
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(207,238,255,0.35)';
  ctx.setLineDash([7, 9]);
  ctx.lineWidth = 2;
  for (const z of ZONES.slice(1)) {
    ctx.beginPath();
    ctx.moveTo(z.x0, VIEW.waterY + 8);
    ctx.lineTo(z.x0, VIEW.h - 84);
    ctx.stroke();
  }
  ctx.restore();
  for (const z of ZONES) {
    const cx = (z.x0 + z.x1) / 2;
    const active = game.zone && game.zone.id === z.id &&
      (game.phase === 'wait' || game.phase === 'bite' || game.phase === 'fight');
    text(ctx, z.name + ' · ' + z.depth, cx, VIEW.waterY + 34, 19,
      active ? '#ffe45e' : 'rgba(190,220,245,0.85)', 'center', 900);
  }
  // surface light: lantern + moon reflections shimmering down
  shimmer(ctx, game, 150, '255,190,100', 90);
  shimmer(ctx, game, 332, '255,190,100', 120);
  shimmer(ctx, game, 1092, '255,243,207', 110);
  // moving surface sparkle
  ctx.strokeStyle = 'rgba(207,238,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + game.t * (14 + (i % 5) * 6)) % (VIEW.w + 80)) - 40;
    const y = VIEW.waterY + 8 + (i % 4) * 13;
    const w = 16 + (i % 3) * 12;
    ctx.globalAlpha = 0.24 + 0.3 * Math.abs(Math.sin(game.t * 1.6 + i));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 3, x + w, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(220,245,255,0.75)';
  ctx.fillRect(0, VIEW.waterY, VIEW.w, 3);
  // ambient fish shadows cruising their zones
  for (const fish of game.ambientFish) {
    drawFishShadow(ctx, fish.species, fish.x,
      fish.y + Math.sin(game.t + fish.wiggle) * 6,
      fish.size, fish.dir < 0, fish.wiggle);
  }
  // ripples
  for (const r of game.ripples) {
    if (r.t < 0) continue;
    ctx.save();
    ctx.globalAlpha = 0.55 * (1 - r.t / r.life);
    ctx.strokeStyle = '#cfeeff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function shimmer(ctx, game, cx, color, width) {
  for (let i = 0; i < 15; i++) {
    const y = VIEW.waterY + 10 + i * 15;
    const w = width * (0.32 + i * 0.055) *
      (0.7 + 0.3 * Math.sin(game.t * 2.4 + i * 1.7));
    const x = cx + Math.sin(game.t * 1.8 + i * 2.3) * 9;
    ctx.fillStyle = 'rgba(' + color + ',' + (0.20 - i * 0.011) + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function lantern(ctx, game, x, y, scale) {
  const flicker = 0.9 + 0.1 * Math.sin(game.t * 9 + x);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 92 * scale);
  glow.addColorStop(0, 'rgba(255,196,110,' + 0.55 * flicker + ')');
  glow.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 96 * scale, y - 96 * scale, 192 * scale, 192 * scale);
  ctx.fillStyle = '#2a1c10';
  ctx.fillRect(x - 11 * scale, y - 20 * scale, 22 * scale, 40 * scale);
  const flame = ctx.createRadialGradient(x, y, 1, x, y, 15 * scale);
  flame.addColorStop(0, '#fff6d8');
  flame.addColorStop(0.55, '#ffc46e');
  flame.addColorStop(1, 'rgba(255,140,60,0.15)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(x, y, 8.5 * scale, 13 * scale * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#17100a';
  ctx.lineWidth = 2.4 * scale;
  ctx.strokeRect(x - 11 * scale, y - 20 * scale, 22 * scale, 40 * scale);
  ctx.beginPath();
  ctx.moveTo(x - 14 * scale, y - 20 * scale);
  ctx.lineTo(x + 14 * scale, y - 20 * scale);
  ctx.stroke();
}

function drawPier(ctx, game) {
  const deckY = VIEW.waterY - 18;
  // posts down into the water
  ctx.fillStyle = '#241708';
  for (const px of [36, 150, 262, 344]) {
    ctx.fillRect(px, deckY, 17, 150);
    ctx.fillStyle = 'rgba(255,196,110,0.13)';
    ctx.fillRect(px, deckY, 4, 150);
    ctx.fillStyle = '#241708';
  }
  // deck planks with lantern-warm tops
  for (let i = 0; i < 12; i++) {
    const x = i * 31;
    const warm = 0.5 + 0.5 * Math.sin(i * 2.1);
    ctx.fillStyle = 'rgb(' + Math.round(92 + warm * 26) + ',' +
      Math.round(60 + warm * 16) + ',34)';
    ctx.fillRect(x, deckY, 29, 17);
    ctx.fillStyle = 'rgba(255,205,130,0.35)';
    ctx.fillRect(x, deckY, 29, 3);
  }
  ctx.fillStyle = '#1c1106';
  ctx.fillRect(0, deckY + 17, 372, 7);
  // lantern posts
  ctx.fillStyle = '#1c1106';
  ctx.fillRect(144, deckY - 118, 9, 118);
  ctx.fillRect(326, deckY - 104, 9, 104);
  lantern(ctx, game, 148, deckY - 132, 1);
  lantern(ctx, game, 330, deckY - 118, 0.9);
  // crate + bucket of tonight's catch beside the angler
  ctx.fillStyle = '#6b4a26';
  ctx.fillRect(66, deckY - 44, 52, 44);
  ctx.strokeStyle = '#3d2812';
  ctx.lineWidth = 3;
  ctx.strokeRect(66, deckY - 44, 52, 44);
  ctx.beginPath();
  ctx.moveTo(66, deckY - 44);
  ctx.lineTo(118, deckY);
  ctx.moveTo(118, deckY - 44);
  ctx.lineTo(66, deckY);
  ctx.stroke();
  ctx.fillStyle = '#31556e';
  ctx.beginPath();
  ctx.moveTo(128, deckY - 38);
  ctx.lineTo(168, deckY - 38);
  ctx.lineTo(162, deckY);
  ctx.lineTo(134, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#9fc6dd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(148, deckY - 38, 20, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (game.dayCatches > 0) {
    // a tail flopping out of the bucket: the catch, kept
    const sp = game.recent.length ? game.recent[0].species : null;
    if (sp) {
      ctx.save();
      ctx.translate(148, deckY - 46);
      ctx.rotate(-0.7 + Math.sin(game.t * 7) * 0.22);
      drawFish(ctx, sp, 0, 0, 30, false, game.t * 9, 1);
      ctx.restore();
    }
  }
}

function rodBend(game) {
  if (game.phase === 'fight' && game.fight) {
    return 0.25 + game.fight.tension / 100 * 0.85;
  }
  if (game.phase === 'charge') return -0.35 - game.power * 0.4;
  if (game.phase === 'bite') return 0.9;
  if (game.phase === 'wait') return 0.18;
  return 0.06;
}

function drawAngler(ctx, game) {
  const deckY = VIEW.waterY - 18;
  const x = 222, feet = deckY;
  const lean = game.phase === 'fight' ? -7 : game.phase === 'charge' ? 5 : 0;
  const bob = Math.sin(game.t * 2.2) * 1.6;
  ctx.save();
  ctx.translate(x, feet + bob * 0.3);
  // silhouette with warm rim light from the lanterns
  ctx.fillStyle = '#10182e';
  ctx.strokeStyle = '#10182e';
  ctx.lineCap = 'round';
  // legs
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.lineTo(-16, -2);
  ctx.moveTo(2, -62);
  ctx.lineTo(20, -2);
  ctx.stroke();
  // coat body, leaning into the fight
  ctx.beginPath();
  ctx.moveTo(-19, -58);
  ctx.quadraticCurveTo(-24 + lean, -118, -6 + lean, -140);
  ctx.quadraticCurveTo(16 + lean, -146, 22 + lean, -112);
  ctx.quadraticCurveTo(24, -76, 17, -56);
  ctx.closePath();
  ctx.fill();
  // scarf tail in the night breeze
  ctx.fillStyle = '#c94f3d';
  ctx.beginPath();
  ctx.moveTo(-8 + lean, -138);
  ctx.quadraticCurveTo(-38 + Math.sin(game.t * 3.4) * 6, -128,
    -44 + Math.sin(game.t * 3.4 + 1) * 7, -106);
  ctx.quadraticCurveTo(-24, -112, -6 + lean, -122);
  ctx.closePath();
  ctx.fill();
  // head + sou'wester hat
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(8 + lean, -156, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a33a';
  ctx.beginPath();
  ctx.ellipse(6 + lean, -166, 27, 8, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(8 + lean, -168, 15, Math.PI, 0);
  ctx.fill();
  // arms to the rod grip
  ctx.strokeStyle = '#10182e';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(10 + lean, -128);
  ctx.quadraticCurveTo(38, -112, 58, -102);
  ctx.moveTo(6 + lean, -118);
  ctx.quadraticCurveTo(30, -98, 46, -90);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(58, -102, 7, 0, Math.PI * 2);
  ctx.arc(46, -90, 7, 0, Math.PI * 2);
  ctx.fill();
  // rim light
  ctx.strokeStyle = 'rgba(255,196,110,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(20 + lean, -138);
  ctx.quadraticCurveTo(26 + lean, -100, 18, -60);
  ctx.stroke();
  ctx.restore();

  // the rod: grip in both hands, tip bending with the load
  const grip = { x: x + 52, y: feet - 96 };
  const bend = rodBend(game);
  const tip = {
    x: ROD_TIP.x - bend * 26,
    y: ROD_TIP.y + bend * 34,
  };
  const ctrl = {
    x: (grip.x + tip.x) / 2 + 16,
    y: (grip.y + tip.y) / 2 - 26 + bend * 30,
  };
  ctx.strokeStyle = '#3d2812';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 30, feet - 78);
  ctx.lineTo(grip.x, grip.y);
  ctx.stroke();
  ctx.strokeStyle = '#7a4a22';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,205,130,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y - 2);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y - 2, tip.x, tip.y - 1);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#c8d4e2';
  ctx.beginPath();
  ctx.arc(grip.x - 4, grip.y + 13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a6b8a';
  ctx.beginPath();
  ctx.arc(grip.x - 4, grip.y + 13, 4, 0, Math.PI * 2);
  ctx.fill();
  return tip;
}

function drawLine(ctx, game, tip) {
  let end = null;
  if (game.phase === 'cast' || game.phase === 'wait' || game.phase === 'bite') {
    end = game.bobber;
  } else if (game.phase === 'fight' && game.fight) {
    const pos = fishFightPos(game.fight, VIEW.waterY, game.t);
    end = { x: pos.x - (40 + game.fight.species.fight * 30) * 0.92, y: pos.y - 4 };
  }
  if (!end) return;
  const taut = game.phase === 'fight';
  const sag = taut ? 6 : Math.max(10, (end.x - tip.x) * 0.11);
  ctx.strokeStyle = taut && game.fight.tension > 84
    ? 'rgba(255,120,110,0.95)' : 'rgba(235,245,255,0.9)';
  ctx.lineWidth = taut ? 2.4 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2,
    Math.max(tip.y, end.y) + sag - 30, end.x, end.y);
  ctx.stroke();
}

function drawBobberAndFish(ctx, game) {
  if (game.phase === 'wait' || game.phase === 'bite') {
    const b = game.bobber;
    const dip = game.phase === 'bite' ? 15 :
      (game.waiting ? game.waiting.dip * 8 : 0);
    const bobY = VIEW.waterY + 2 + Math.sin(game.t * 3.2) * 2.4 + dip;
    // the shadow closing in under the surface
    if (game.waiting) {
      const w = game.waiting;
      drawFishShadow(ctx, w.species, w.shadowX,
        VIEW.waterY + 44 + Math.sin(game.t * 2.4) * 5,
        34 + w.species.fight * 22, w.shadowX > b.x, game.t * 6);
    }
    ctx.save();
    ctx.translate(b.x, bobY);
    ctx.rotate(Math.sin(game.t * 3.2) * 0.14);
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.arc(0, 0, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#2a1c10';
    ctx.fillRect(-2, -24, 4, 15);
    ctx.fillStyle = game.phase === 'bite' ? '#ffe45e' : '#ffc46e';
    ctx.beginPath();
    ctx.arc(0, -26, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (game.phase === 'bite') {
      const pulse = 1 + Math.sin(game.t * 18) * 0.16;
      ctx.save();
      ctx.translate(b.x, bobY - 86);
      ctx.scale(pulse, pulse);
      text(ctx, '!', 0, 0, 84, '#ffe45e', 'center', 900);
      ctx.restore();
      text(ctx, 'STRIKE!', b.x, bobY - 140, 34, '#ffe45e', 'center', 900);
    }
  }
  if (game.phase === 'cast' && game.bobber) {
    const b = game.bobber;
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(b.x, b.y + 3, 9, 0, Math.PI);
    ctx.fill();
  }
  if (game.phase === 'fight' && game.fight) {
    const f = game.fight;
    const pos = fishFightPos(f, VIEW.waterY, game.t);
    const size = 40 + f.species.fight * 30;
    // spray where it thrashes
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#cfeeff';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(pos.x, VIEW.waterY + 6, 44 + i * 22 +
        Math.sin(game.t * 9 + i) * 7, 9 + i * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(pos.leaping ? -0.5 : Math.sin(game.t * 7) * 0.14);
    drawFish(ctx, f.species, 0, 0, size, true, game.t * 11, 1);
    ctx.restore();
    // the hook, in the mouth, on the end of the line
    ctx.strokeStyle = '#e8eef8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pos.x - size * 0.92, pos.y - 2, 8, Math.PI * 0.2, Math.PI * 1.5);
    ctx.stroke();
  }
}

function drawAimGuide(ctx, game, tip) {
  if (game.phase !== 'aim' && game.phase !== 'charge') return;
  const power = game.phase === 'charge' ? game.power : 0.55;
  const rad = game.angle * Math.PI / 180;
  const speed = (330 + power * 470) * ROD_MULT[game.gear.rod];
  let x = ROD_TIP.x, y = ROD_TIP.y;
  let vx = Math.cos(rad) * speed, vy = -Math.sin(rad) * speed;
  const dt = 1 / 30;
  ctx.fillStyle = '#ffe9b8';
  let landX = x;
  for (let i = 0; i < 90; i++) {
    vy += 900 * dt;
    x += vx * dt;
    y += vy * dt;
    if (y >= VIEW.waterY) { landX = x; break; }
    if (i % 2 === 0) {
      ctx.globalAlpha = 0.9 - i * 0.007;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha *= 0.8;
      ctx.strokeStyle = 'rgba(60,32,8,0.9)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    landX = x;
  }
  ctx.globalAlpha = 1;
  const zone = zoneAt(clamp(landX, 0, VIEW.w - 24));
  ctx.strokeStyle = '#ffe45e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(clamp(landX, 0, VIEW.w - 24), VIEW.waterY + 5, 30, 8, 0, 0,
    Math.PI * 2);
  ctx.stroke();
  text(ctx, zone.name, clamp(landX, 90, VIEW.w - 110), VIEW.waterY - 30, 20,
    '#ffe45e', 'center', 900);
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.save();
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of game.floaters) {
    ctx.save();
    ctx.globalAlpha = 1 - f.t / f.life;
    text(ctx, f.text, f.x, f.y, f.size, f.color, 'center', 900);
    ctx.restore();
  }
}

export function render(ctx, game) {
  ctx.save();
  if (game.trauma > 0.01) {
    const s = game.trauma * game.trauma * 13;
    ctx.translate(Math.sin(game.t * 71) * s, Math.cos(game.t * 83) * s);
  }
  drawSky(ctx, game);
  drawWater(ctx, game);
  drawPier(ctx, game);
  const tip = drawAngler(ctx, game);
  drawAimGuide(ctx, game, tip);
  drawLine(ctx, game, tip);
  drawBobberAndFish(ctx, game);
  drawParticles(ctx, game);
  ctx.restore();

  if (game.phase !== 'title') {
    drawTopBar(ctx, game);
    if (!game.overlay) {
      drawPowerMeter(ctx, game);
      drawTensionMeter(ctx, game);
      drawPrompt(ctx, game);
    }
    drawMessage(ctx, game);
  }
  drawCatchBanner(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game);
  if (game.phase === 'dayend') drawDayEnd(ctx, game);
  if (game.overlay === 'log') drawLogbook(ctx, game);
  if (game.overlay === 'shop') drawShop(ctx, game);
}
