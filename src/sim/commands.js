// @ts-check
// A Command is everything a pilot (keyboard+mouse, party AI, enemy AI, or a remote
// co-op player) can ask a ship to do during one tick. The sim never knows who sent it.
//
// 2D control scheme (twin-stick): move in screen directions, aim with the cursor.

/**
 * @typedef {Object} Command
 * @property {number} moveX    -1 (left) .. 1 (right), screen direction
 * @property {number} moveY    -1 (up) .. 1 (down), screen direction
 * @property {number | null} aim  angle (radians) the ship should face; null = keep current facing
 * @property {boolean} boost
 * @property {boolean} brake
 * @property {'dash' | 'spin' | null} dodge  one-shot: set only on the tick it was pressed.
 *           'dash' goes in the current move direction.
 * @property {boolean} fire    primary weapon held (auto-fires the chain)
 * @property {boolean} charge  charged-shot button held; the shot fires on release
 * @property {boolean} skill   one-shot: E pressed this tick (skill, or forte release when full)
 * @property {boolean} ultimate one-shot: Q pressed this tick
 */

/** @returns {Command} */
export function idleCommand() {
  return { moveX: 0, moveY: 0, aim: null, boost: false, brake: false, dodge: null, fire: false, charge: false, skill: false, ultimate: false };
}
