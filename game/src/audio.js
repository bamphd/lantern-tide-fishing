// WebAudio synth: no audio files, every sound made from oscillators and
// filtered noise. A bite you can hear, a reel that clicks, a catch that
// lands with a coin-bright arpeggio scaled by rarity.

import { mulberry32 } from './random.js';

const noiseRng = mulberry32(987654321);
let ctx = null;
let master = null;
let muted = false;

export function audioInit() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWater();
}

export function audioToggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, delay) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + (delay || 0);
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (noiseRng() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq || 900;
  const gain = ctx.createGain();
  gain.gain.value = vol || 0.25;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

// Gentle looping water: brown noise through a slow-breathing lowpass.
function startWater() {
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = noiseRng() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  castCharge(p) { tone(180 + p * 320, 0.07, 'triangle', 0.05); },
  cast() { noiseBurst(0.35, 0.16, 1600); tone(520, 0.3, 'sine', 0.06, 240); },
  splash(big) {
    noiseBurst(big ? 0.5 : 0.28, big ? 0.4 : 0.22, big ? 700 : 1100);
    tone(big ? 160 : 220, 0.25, 'sine', 0.12, 70);
  },
  nibble() { tone(880, 0.06, 'sine', 0.08); },
  bite() {
    tone(1175, 0.12, 'square', 0.1);
    tone(1568, 0.18, 'square', 0.1, null, 0.09);
    noiseBurst(0.2, 0.2, 900);
  },
  hookPerfect() { tone(988, 0.15, 'triangle', 0.18); tone(1480, 0.25, 'triangle', 0.18, null, 0.08); },
  reelClick() { noiseBurst(0.03, 0.07, 3200); },
  strain() { tone(96, 0.16, 'sawtooth', 0.07, 82); },
  snap() { noiseBurst(0.18, 0.35, 2400); tone(300, 0.3, 'sawtooth', 0.12, 60, 0.03); },
  escape() { tone(440, 0.4, 'sine', 0.12, 180); noiseBurst(0.3, 0.15, 800, 0.05); },
  coin() { tone(1568, 0.09, 'square', 0.07); tone(2093, 0.22, 'square', 0.07, null, 0.07); },
  buy() { sfx.coin(); tone(1047, 0.2, 'triangle', 0.12, null, 0.14); },
  denied() { tone(196, 0.18, 'square', 0.08); tone(147, 0.24, 'square', 0.08, null, 0.12); },
  catchFanfare(rarity) {
    const steps = { common: 3, uncommon: 4, rare: 5, epic: 6, legendary: 8 };
    const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
    const n = steps[rarity] || 3;
    for (let i = 0; i < n; i++) {
      tone(scale[i], 0.32, 'triangle', 0.16, null, i * 0.09);
    }
    noiseBurst(0.4, 0.18, 700);
  },
};
