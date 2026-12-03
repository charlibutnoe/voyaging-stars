// @ts-check
// Ship flight: turning, thrust, boost, brake, side dodge, spin dodge, dodge charges.
// Decided rules (docs/03-combat-flight.md): A/D rotate the ship, no invulnerability
// frames, spin shrinks the hitbox, side dodge and spin share recharging charges.

import { approach, clamp, length, wrapAngle } from '../../core/math.js';

/**
 * @param {import('../entities.js').Ship} ship
 * @param {import('../commands.js').Command} cmd
 * @param {number} dt
 * @param {Array<import('../../core/events.js').GameEvent>} events
 */
export function updateShipMovement(ship, cmd, dt, events) {
  const f = ship.flight;

  updateDodgeCharges(ship, dt);

  // --- Turning: angular speed ramps toward the requested turn rate (gives the ship weight).
  const targetAngVel = clamp(cmd.turn, -1, 1) * f.turnRate;
  ship.angVel = approach(ship.angVel, targetAngVel, f.turnAccel * dt);
  ship.angle = wrapAngle(ship.angle + ship.angVel * dt);

  const fwdX = Math.cos(ship.angle);
  const fwdY = Math.sin(ship.angle);

  // --- Boost meter. Boost always pushes forward, even without W.
  const wantsBoost = cmd.boost && ship.boost.meter > 0;
  if (wantsBoost) {
    if (!ship.boost.active) events.push({ type: 'boostStart', id: ship.id });
    ship.boost.meter = Math.max(0, ship.boost.meter - f.boostDrain * dt);
    ship.boost.regenTimer = f.boostRegenDelay;
  } else {
    ship.boost.regenTimer -= dt;
    if (ship.boost.regenTimer <= 0) ship.boost.meter += f.boostRegen * dt;
  }
  ship.boost.meter = clamp(ship.boost.meter, 0, f.boostMax);
  ship.boost.active = wantsBoost;

  // --- Thrust along the nose. Forward thrust stops adding speed at the cap,
  // so the cap is a real limit (excess speed from dodges/bumps still bleeds off below).
  const thrust = wantsBoost ? 1 : clamp(cmd.thrust, -1, 1);
  const cap = f.maxSpeed * (wantsBoost ? f.boostSpeedMult : 1);
  if (thrust > 0) {
    const accel = f.thrustAccel * (wantsBoost ? f.boostAccelMult : 1) * thrust;
    const fwdSpeed = ship.vx * fwdX + ship.vy * fwdY;
    const add = Math.max(0, Math.min(accel * dt, cap - fwdSpeed));
    ship.vx += fwdX * add;
    ship.vy += fwdY * add;
  } else if (thrust < 0) {
    const accel = f.thrustAccel * f.reverseFactor * thrust;
    ship.vx += fwdX * accel * dt;
    ship.vy += fwdY * accel * dt;
  }

  // --- Dodges (one-shot commands).
  if (cmd.dodge && ship.dodge.charges > 0) {
    if (cmd.dodge === 'spin') {
      ship.spin.timer = f.spinDuration;
      events.push({ type: 'spinDodge', id: ship.id });
    } else {
      const side = cmd.dodge === 'right' ? 1 : -1;
      // Right-hand side of the ship (screen y points down, angles turn clockwise).
      const rightX = -fwdY;
      const rightY = fwdX;
      ship.vx += rightX * side * f.sideDodgeImpulse;
      ship.vy += rightY * side * f.sideDodgeImpulse;
      ship.dodge.dashTimer = f.sideDodgeDuration;
      events.push({ type: 'sideDodge', id: ship.id, side });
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

  ship.fx.thrusting = thrust > 0;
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
 * Radius used when checking whether an attack hits this ship.
 * Smaller than the ship's art on purpose, and halved (by default) during a spin.
 * @param {import('../entities.js').Ship} ship
 */
export function getHitRadius(ship) {
  const r = ship.flight.hitboxRadius;
  return ship.spin.timer > 0 ? r * ship.flight.spinHitboxScale : r;
}
