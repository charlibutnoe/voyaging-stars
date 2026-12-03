// @ts-check
// Entity factories. Entities are plain data objects; systems update them.

import { TAU } from '../core/math.js';

/**
 * Flight stats come from ship data (src/data/ships/*.json -> "flight").
 * The ship keeps a reference, so the debug panel can tune them live.
 * @typedef {Object} FlightStats
 * @property {number} turnRate          max turn speed (radians/s)
 * @property {number} turnAccel         how fast turning ramps up/down (radians/s^2)
 * @property {number} thrustAccel       forward acceleration (px/s^2)
 * @property {number} reverseFactor     reverse thrust as a fraction of forward
 * @property {number} maxSpeed          cruise speed cap (px/s)
 * @property {number} drag              passive slowdown (per second, exponential)
 * @property {number} overSpeedDrag     how hard speed above the cap is pulled back
 * @property {number} boostSpeedMult    speed cap multiplier while boosting
 * @property {number} boostAccelMult    thrust multiplier while boosting
 * @property {number} boostMax          boost meter size
 * @property {number} boostDrain        meter used per second of boost
 * @property {number} boostRegen        meter regained per second
 * @property {number} boostRegenDelay   seconds after boosting before regen starts
 * @property {number} brakeDrag         extra slowdown while braking
 * @property {number} sideDodgeImpulse  sideways speed added by a side dodge (px/s)
 * @property {number} sideDodgeDuration seconds the dash ignores the speed cap
 * @property {number} spinDuration      seconds a spin dodge lasts
 * @property {number} spinHitboxScale   hitbox size multiplier during a spin
 * @property {number} dodgeCharges      max dodge charges
 * @property {number} dodgeRecharge     seconds to regain one charge
 * @property {number} hitboxRadius      radius used for getting hit by attacks (px)
 * @property {number} bodyRadius        radius used for bumping into asteroids (px)
 */

/**
 * @param {string} id
 * @param {{ id: string, name: string, flight: FlightStats }} shipData
 * @param {number} x @param {number} y @param {number} angle
 */
export function createShip(id, shipData, x, y, angle) {
  const flight = shipData.flight;
  return {
    id,
    kind: /** @type {'ship'} */ ('ship'),
    dataId: shipData.id,
    name: shipData.name,
    flight,
    x, y, vx: 0, vy: 0,
    angle, angVel: 0,
    prev: { x, y, angle },
    boost: { meter: flight.boostMax, regenTimer: 0, active: false },
    dodge: { charges: flight.dodgeCharges, rechargeTimer: 0, dashTimer: 0 },
    spin: { timer: 0 },
    // Visual hints for the renderer (the sim does not draw anything).
    fx: { thrusting: false, braking: false },
  };
}

/** @typedef {ReturnType<typeof createShip>} Ship */

/**
 * @param {string} id
 * @param {import('../core/rng.js').Rng} rng
 * @param {number} x @param {number} y @param {number} radius
 */
export function createAsteroid(id, rng, x, y, radius) {
  const count = rng.int(7, 11);
  /** @type {Array<{ a: number, r: number }>} */
  const verts = [];
  for (let i = 0; i < count; i++) {
    verts.push({ a: (i / count) * TAU, r: radius * rng.range(0.78, 1.12) });
  }
  return {
    id,
    kind: /** @type {'asteroid'} */ ('asteroid'),
    x, y, radius,
    angle: rng.range(0, TAU),
    spin: rng.range(-0.25, 0.25),
    shade: rng.range(0.75, 1.1),
    verts,
  };
}

/** @typedef {ReturnType<typeof createAsteroid>} Asteroid */
