// @ts-check
// Small math helpers shared by sim and render.

export const TAU = Math.PI * 2;

/** @param {number} v @param {number} min @param {number} max */
export const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

/** @param {number} a @param {number} b @param {number} t */
export const lerp = (a, b, t) => a + (b - a) * t;

/** Wrap an angle to (-PI, PI]. @param {number} a */
export function wrapAngle(a) {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}

/** Interpolate angles along the shortest arc. @param {number} a @param {number} b @param {number} t */
export const lerpAngle = (a, b, t) => a + wrapAngle(b - a) * t;

/** Move `current` toward `target` by at most `maxDelta`. @param {number} current @param {number} target @param {number} maxDelta */
export function approach(current, target, maxDelta) {
  if (current < target) return Math.min(current + maxDelta, target);
  return Math.max(current - maxDelta, target);
}

/** @param {number} x @param {number} y */
export const length = (x, y) => Math.sqrt(x * x + y * y);
