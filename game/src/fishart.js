// Fish drawn from code, one silhouette per species shape, so a catch
// reads as itself in the fight, on the banner and in the logbook.
// drawFish(ctx, species, x, y, size, flip, wiggle, alpha)

import { RARITY } from './config.js';

function bodyPath(ctx, shape, s) {
  ctx.beginPath();
  if (shape === 'round') {
    ctx.ellipse(0, 0, s * 0.62, s * 0.55, 0, 0, Math.PI * 2);
  } else if (shape === 'eel') {
    ctx.moveTo(-s, 0);
    ctx.quadraticCurveTo(-s * 0.3, -s * 0.34, s * 0.55, -s * 0.16);
    ctx.quadraticCurveTo(s, -s * 0.05, s, s * 0.08);
    ctx.quadraticCurveTo(s * 0.4, s * 0.3, -s * 0.35, s * 0.26);
    ctx.quadraticCurveTo(-s * 0.8, s * 0.2, -s, 0);
  } else if (shape === 'ray') {
    ctx.moveTo(-s * 1.15, 0);
    ctx.quadraticCurveTo(-s * 0.2, -s * 0.72, s * 0.75, -s * 0.3);
    ctx.quadraticCurveTo(s * 1.05, 0, s * 0.75, s * 0.3);
    ctx.quadraticCurveTo(-s * 0.2, s * 0.72, -s * 1.15, 0);
  } else if (shape === 'jaw') {
    ctx.moveTo(-s, 0);
    ctx.quadraticCurveTo(-s * 0.35, -s * 0.62, s * 0.45, -s * 0.5);
    ctx.quadraticCurveTo(s * 1.02, -s * 0.34, s * 1.05, -s * 0.05);
    ctx.lineTo(s * 0.72, s * 0.12);
    ctx.lineTo(s * 1.0, s * 0.34);
    ctx.quadraticCurveTo(s * 0.3, s * 0.58, -s * 0.4, s * 0.42);
    ctx.quadraticCurveTo(-s * 0.85, s * 0.28, -s, 0);
  } else if (shape === 'perch') {
    ctx.moveTo(-s, 0);
    ctx.quadraticCurveTo(-s * 0.4, -s * 0.78, s * 0.35, -s * 0.62);
    ctx.quadraticCurveTo(s * 0.95, -s * 0.4, s, 0);
    ctx.quadraticCurveTo(s * 0.9, s * 0.5, s * 0.25, s * 0.62);
    ctx.quadraticCurveTo(-s * 0.45, s * 0.72, -s, 0);
  } else { // minnow, sleek
    ctx.moveTo(-s, 0);
    ctx.quadraticCurveTo(-s * 0.25, -s * 0.5, s * 0.55, -s * 0.34);
    ctx.quadraticCurveTo(s * 1.02, -s * 0.12, s * 1.05, 0);
    ctx.quadraticCurveTo(s * 0.95, s * 0.3, s * 0.4, s * 0.42);
    ctx.quadraticCurveTo(-s * 0.35, s * 0.5, -s, 0);
  }
  ctx.closePath();
}

function tailPath(ctx, shape, s, wiggle) {
  const sway = Math.sin(wiggle) * s * 0.22;
  ctx.beginPath();
  if (shape === 'ray') {
    ctx.moveTo(-s * 1.05, 0);
    ctx.quadraticCurveTo(-s * 1.7, sway * 0.4, -s * 2.15, sway);
    ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.stroke();
    return;
  }
  if (shape === 'eel') {
    ctx.moveTo(-s * 0.95, 0);
    ctx.quadraticCurveTo(-s * 1.45, sway, -s * 1.8, sway * 1.5);
    ctx.lineWidth = Math.max(2, s * 0.12);
    ctx.lineCap = 'round';
    ctx.stroke();
    return;
  }
  const spread = shape === 'round' ? 0.34 : 0.52;
  ctx.moveTo(-s * 0.92, 0);
  ctx.lineTo(-s * 1.42, -s * spread + sway);
  ctx.lineTo(-s * 1.28, sway * 0.6);
  ctx.lineTo(-s * 1.42, s * spread + sway);
  ctx.closePath();
  ctx.fill();
}

function markings(ctx, species, s) {
  ctx.save();
  bodyPath(ctx, species.shape, s);
  ctx.clip();
  // pale belly
  ctx.fillStyle = species.belly;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(s * 0.05, s * 0.52, s * 0.95, s * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (species.id === 'moonstripe') {
    ctx.fillStyle = '#eaf6ff';
    ctx.fillRect(-s, -s * 0.14, s * 2.1, s * 0.2);
  } else if (species.id === 'gloam' || species.id === 'copperfin') {
    ctx.fillStyle = 'rgba(10,20,16,0.35)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(-s * 0.55 + i * s * 0.34, -s * 0.8, s * 0.13, s * 1.6);
    }
  } else if (species.id === 'starback' || species.id === 'auroray') {
    ctx.fillStyle = '#fff6c8';
    const dots = [[-0.5, -0.25], [-0.1, -0.4], [0.3, -0.2], [0.05, 0.05],
      [-0.35, 0.12], [0.55, -0.35], [-0.7, 0.02]];
    for (const d of dots) {
      ctx.beginPath();
      ctx.arc(d[0] * s, d[1] * s, Math.max(1.6, s * 0.055), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.id === 'lanternjaw') {
    // the lure that gives it its name
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath();
    ctx.moveTo(s * 0.45, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.95, -s * 1.05, s * 1.25, -s * 0.72);
    ctx.stroke();
    const g = ctx.createRadialGradient(s * 1.25, -s * 0.7, 0,
      s * 1.25, -s * 0.7, s * 0.42);
    g.addColorStop(0, 'rgba(160,255,230,0.95)');
    g.addColorStop(1, 'rgba(160,255,230,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s * 1.25, -s * 0.7, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else if (species.id === 'oldember') {
    ctx.strokeStyle = 'rgba(255,176,84,0.9)';
    ctx.lineWidth = Math.max(2, s * 0.06);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.5 + i * s * 0.4, -s * 0.55);
      ctx.quadraticCurveTo(-s * 0.35 + i * s * 0.4, 0,
        -s * 0.5 + i * s * 0.4, s * 0.5);
      ctx.stroke();
    }
  } else if (species.id === 'cinder') {
    ctx.fillStyle = 'rgba(255,220,150,0.8)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.1, -s * 0.18, s * 0.55, s * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFish(ctx, species, x, y, size, flip, wiggle, alpha) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -1 : 1, 1);
  ctx.rotate(Math.sin(wiggle * 0.7) * 0.06);
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  const glow = RARITY[species.rarity].glow;
  if (glow > 0 && ctx.globalAlpha > 0.5) {
    ctx.shadowColor = RARITY[species.rarity].color;
    ctx.shadowBlur = glow;
  }
  ctx.fillStyle = species.fin;
  ctx.strokeStyle = species.fin;
  tailPath(ctx, species.shape, s, wiggle);
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-s * 0.25, -s * 0.42);
  ctx.quadraticCurveTo(s * 0.05, -s * 0.85, s * 0.42, -s * 0.45);
  ctx.quadraticCurveTo(s * 0.05, -s * 0.32, -s * 0.25, -s * 0.42);
  ctx.fill();
  const grad = ctx.createLinearGradient(0, -s * 0.7, 0, s * 0.7);
  grad.addColorStop(0, species.body);
  grad.addColorStop(1, species.fin);
  ctx.fillStyle = grad;
  bodyPath(ctx, species.shape, s);
  ctx.fill();
  ctx.shadowBlur = 0;
  markings(ctx, species, s);
  // pectoral fin, beating with the wiggle
  ctx.fillStyle = species.fin;
  ctx.save();
  ctx.translate(s * 0.28, s * 0.22);
  ctx.rotate(0.5 + Math.sin(wiggle * 2) * 0.35);
  ctx.beginPath();
  ctx.ellipse(s * 0.16, 0, s * 0.24, s * 0.1, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // eye + mouth: the hook goes in the mouth, so the mouth must show
  ctx.fillStyle = '#0b1020';
  ctx.beginPath();
  ctx.arc(s * 0.68, -s * 0.16, Math.max(2, s * 0.09), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(s * 0.71, -s * 0.2, Math.max(1, s * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(8,12,24,0.75)';
  ctx.lineWidth = Math.max(1.6, s * 0.045);
  ctx.beginPath();
  ctx.arc(s * 0.92, s * 0.05, s * 0.13, Math.PI * 0.35, Math.PI * 1.25);
  ctx.stroke();
  ctx.restore();
}

// A shadow under the surface: same silhouette, no colour, all promise.
export function drawFishShadow(ctx, species, x, y, size, flip, wiggle) {
  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.translate(x, y);
  ctx.scale(flip ? -1 : 1, 0.82);
  ctx.fillStyle = '#04101e';
  ctx.strokeStyle = '#04101e';
  tailPath(ctx, species.shape, size, wiggle);
  bodyPath(ctx, species.shape, size);
  ctx.fill();
  ctx.restore();
}
