// @ts-check
// Seeded random number generator (mulberry32). The simulation must use this,
// never Math.random(), so that the same seed + same commands = same result.

/**
 * @param {number} seed
 */
export function createRng(seed) {
  let state = seed >>> 0;

  /** @returns {number} float in [0, 1) */
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    /** float in [min, max) */
    range: (/** @type {number} */ min, /** @type {number} */ max) => min + (max - min) * next(),
    /** integer in [min, max] */
    int: (/** @type {number} */ min, /** @type {number} */ max) => Math.floor(min + (max - min + 1) * next()),
    getState: () => state,
    setState: (/** @type {number} */ s) => {
      state = s >>> 0;
    },
  };
}

/** @typedef {ReturnType<typeof createRng>} Rng */

/**
 * Stable integer hash of grid coordinates, for procedural visuals (e.g. starfield cells).
 * @param {number} x
 * @param {number} y
 * @param {number} salt
 */
export function hash3(x, y, salt) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
