// A small seeded random number generator (mulberry32): the same seed gives the same level,
// so a level's layout, guard routes and screenshots are all repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  const random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  random.int = (min, max) => min + Math.floor(random() * (max - min + 1));
  random.pick = (list) => list[Math.floor(random() * list.length)];
  random.range = (min, max) => min + random() * (max - min);
  return random;
}

/** A stable integer hash of a level's coordinates, so every level has its own fixed seed. */
export function levelSeed(row, stop) {
  let h = Math.imul(row + 1, 0x9e3779b1) ^ Math.imul(stop + 7, 0x85ebca77);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
