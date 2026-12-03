// @ts-check
// A Command is everything a pilot (keyboard, party AI, enemy AI, or a remote
// co-op player) can ask a ship to do during one tick. The sim never knows who sent it.

/**
 * @typedef {Object} Command
 * @property {number} thrust   -1 (reverse) .. 1 (forward)
 * @property {number} turn     -1 (left / counter-clockwise) .. 1 (right / clockwise)
 * @property {boolean} boost
 * @property {boolean} brake
 * @property {'left' | 'right' | 'spin' | null} dodge  one-shot: set only on the tick it was pressed
 */

/** @returns {Command} */
export function idleCommand() {
  return { thrust: 0, turn: 0, boost: false, brake: false, dodge: null };
}
