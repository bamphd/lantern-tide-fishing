// Seeded randomness: mulberry32. Every fish, surge and star in Lantern
// Tide comes from a seed, so a day can be replayed cast for cast and the
// screenshots render the same frame on every machine.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngRange(rng, lo, hi) {
  return lo + rng() * (hi - lo);
}

export function rngPick(rng, list) {
  return list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
}

// Weighted pick: entries are [value, weight] pairs.
export function rngWeighted(rng, pairs) {
  let total = 0;
  for (const pair of pairs) total += pair[1];
  let roll = rng() * total;
  for (const pair of pairs) {
    roll -= pair[1];
    if (roll <= 0) return pair[0];
  }
  return pairs[pairs.length - 1][0];
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function easeOutBack(t) {
  const c = 1.70158;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}
