// Mulberry32 seeded random. Every campaign and staged shot is reproducible from a seed.
export function createRandom(seed) {
  let a = (Number(seed) || 1) >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function range(random, min, max) {
  return min + (max - min) * random();
}

export function pick(random, list) {
  return list[Math.floor(random() * list.length) % list.length];
}
