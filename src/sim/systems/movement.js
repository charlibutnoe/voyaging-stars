// @ts-check
// Ship flight, 2D twin-stick scheme (docs/03-combat-flight.md, revised after M1 playtest):
// WASD accelerate the ship in screen directions, the ship rotates toward the aim angle,
// Space + direction = dash dodge, Space alone = spin dodge (hitbox shrink).
// No invulnerability frames. Dash and spin share recharging charges.

import { clamp, length, wrapAngle } from '../../core/math.js';
import { getMod } from './kit.js';

/**
 * @param {import('../entities.js').Ship} ship
 * @param {import('../commands.js').Command} cmd
 * @param {number} dt
 * @param {Array<import('../../core/events.js').GameEvent>} events
 */
export function updateShipMovement(ship, cmd, dt, events) {
  const f = ship.flight;

  updateDodgeCharges(ship, dt);

  // --- Facing: rotate toward the aim angle, limited by the ship's turn rate.
  // A locked telegraph (end of a sight-line charge) freezes the facing, so the warning never lies.
  if (cmd.aim !== null && !isAimLocked(ship)) {
    const delta = wrapAngle(cmd.aim - ship.angle);
    const maxStep = f.turnRate * getMod(ship, 'turnRate') * dt;
    ship.angle = wrapAngle(ship.angle + clamp(delta, -maxStep, maxStep));
  }

  // --- Move direction from WASD (normalized so diagonals aren't faster).
  let dirX = clamp(cmd.moveX, -1, 1);
  let dirY = clamp(cmd.moveY, -1, 1);
  const dirLen = length(dirX, dirY);
  if (dirLen > 1) {
    dirX /= dirLen;
    dirY /= dirLen;
  }
  const moving = dirLen > 0;

  // --- Boost meter. Boost pushes in the move direction, or along the nose if not moving.
  const wantsBoost = cmd.boost && ship.boost.meter > 0;
  if (wantsBoost) {
    if (!ship.boost.active) events.push({ type: 'boostStart', id: ship.id });
    ship.boost.meter = Math.max(0, ship.boost.meter - f.boostDrain * dt);
    ship.boost.regenTimer = f.boostRegenDelay;
    if (!moving) {
      dirX = Math.cos(ship.angle);
      dirY = Math.sin(ship.angle);
    }
  } else {
    ship.boost.regenTimer -= dt;
    if (ship.boost.regenTimer <= 0) ship.boost.meter += f.boostRegen * dt;
  }
  ship.boost.meter = clamp(ship.boost.meter, 0, f.boostMax);
  ship.boost.active = wantsBoost;

  // --- Thrust. Adds speed in the input direction only up to the cap, so the cap is a real limit.
  const thrusting = moving || wantsBoost;
  const cap = f.maxSpeed * (wantsBoost ? f.boostSpeedMult : 1);
  if (thrusting) {
    const accel = f.thrustAccel * (wantsBoost ? f.boostAccelMult : 1);
    const speedAlongDir = ship.vx * dirX + ship.vy * dirY;
    const add = Math.max(0, Math.min(accel * dt, cap - speedAlongDir));
    ship.vx += dirX * add;
    ship.vy += dirY * add;
  }

  // --- Dodges (one-shot commands).
  if (cmd.dodge && ship.dodge.charges > 0) {
    ship.dodgeStart = { x: ship.x, y: ship.y, vx: ship.vx, vy: ship.vy }; // for perfect-dodge checks
    if (cmd.dodge === 'dash' && moving) {
      ship.vx += dirX * f.dashImpulse;
      ship.vy += dirY * f.dashImpulse;
      ship.dodge.dashTimer = f.dashDuration;
      events.push({ type: 'dashDodge', id: ship.id, dirX, dirY });
    } else {
      ship.spin.timer = f.spinDuration;
      events.push({ type: 'spinDodge', id: ship.id });
    }
    ship.dodge.charges -= 1;
    if (ship.dodge.rechargeTimer <= 0) ship.dodge.rechargeTimer = f.dodgeRecharge;
  }
  ship.spin.timer = Math.max(0, ship.spin.timer - dt);
  ship.dodge.dashTimer = Math.max(0, ship.dodge.dashTimer - dt);

  // --- Drag, brake and speed cap.
  let damping = f.drag;
  if (cmd.brake) damping += f.brakeDrag;
  const keep = Math.exp(-damping * dt);
  ship.vx *= keep;
  ship.vy *= keep;

  if (ship.dodge.dashTimer <= 0) {
    const speed = length(ship.vx, ship.vy);
    if (speed > cap) {
      const newSpeed = cap + (speed - cap) * Math.exp(-f.overSpeedDrag * dt);
      ship.vx *= newSpeed / speed;
      ship.vy *= newSpeed / speed;
    }
  }

  // --- Integrate position.
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  ship.fx.thrusting = thrusting;
  ship.fx.thrustX = thrusting ? dirX : 0;
  ship.fx.thrustY = thrusting ? dirY : 0;
  ship.fx.braking = cmd.brake;
}

/**
 * One charge comes back every `dodgeRecharge` seconds until full.
 * @param {import('../entities.js').Ship} ship @param {number} dt
 */
function updateDodgeCharges(ship, dt) {
  const f = ship.flight;
  if (ship.dodge.charges > f.dodgeCharges) ship.dodge.charges = f.dodgeCharges;
  if (ship.dodge.charges >= f.dodgeCharges) {
    ship.dodge.rechargeTimer = 0;
    return;
  }
  ship.dodge.rechargeTimer -= dt;
  if (ship.dodge.rechargeTimer <= 0) {
    ship.dodge.charges += 1;
    ship.dodge.rechargeTimer = ship.dodge.charges < f.dodgeCharges ? f.dodgeRecharge : 0;
  }
}

/**
 * True during the last `lockTime` seconds of a charged attack whose telegraph locks the aim.
 * @param {import('../entities.js').Ship} ship
 */
export function isAimLocked(ship) {
  const charged = ship.data.primary?.charged;
  const lock = charged?.telegraph?.lockTime;
  if (!charged || !lock || ship.weapon.chargeTimer <= 0) return false;
  return charged.chargeTime - ship.weapon.chargeTimer <= lock + 1e-9;
}

/**
 * Radius used when checking whether an attack hits this ship.
 * Smaller than the ship's art on purpose, and halved (by default) during a spin.
 * @param {import('../entities.js').Ship} ship
 */
export function getHitRadius(ship) {
  const r = ship.flight.hitboxRadius;
  return ship.spin.timer > 0 ? r * ship.flight.spinHitboxScale : r;
}
