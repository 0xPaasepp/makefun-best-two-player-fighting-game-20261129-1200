// A tiny seeded random generator (mulberry32). The game uses it for the
// drifting embers and snowflakes on the stage, and the screenshot poses use
// it so a ?shot= render is the same every time it is taken.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll a number in [min, max) from a rng function.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one item from an array with a rng function.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
