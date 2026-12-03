// @ts-check
// Enemy AI. Like the keyboard, AI only produces Commands; the same flight and
// weapon systems then run for every ship. Randomness uses world.rng (deterministic).

import { idleCommand } from '../commands.js';
import { TAU, length, wrapAngle } from '../../core/math.js';
import { DT } from '../../core/loop.js';

/**
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 * @returns {import('../commands.js').Command}
 */
export function runEnemyAI(world, ship) {
  const type = ship.data.ai?.type;
  if (type === 'raider') return raider(world, ship);
  if (type === 'gunboat') return gunboat(world, ship);
  if (type === 'lancer') return lancer(world, ship);
  if (type === 'drone') return drone(world, ship);
  return idleCommand(); // dummies and unknown types do nothing
}

/**
 * Raider: aggressive skirmisher that circle-strafes the player (Batch B, after the
 * Halcyon Drift comparison). Numbers live in raider.json -> "ai".
 * Movement, by distance to the player:
 * - beyond leashRange: boost straight back in.
 * - beyond orbitRange + strafeBand: strafing pass on a line just beside the player.
 * - strafe band: close in at a slant (approachAngle off the direct line).
 * - inside orbitRange: circle (orbitAngle off the direct line, nearly sideways).
 * - inside minRange: circle while sliding outward (escapeAngle) so it doesn't ram.
 * The circling direction flips every strafeSwitchMin..Max seconds. Raiders steer
 * away from nearby allies (separation) so a group doesn't stack into one blob.
 * Attacks: the nose follows the flight path until a burst is ready, then swings
 * toward the player; it only fires while within fireCone of the player, so a
 * Raider turning its nose to you is the warning.
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 */
function raider(world, ship) {
  const cmd = idleCommand();
  const ai = /** @type {Record<string, number>} */ (ship.data.ai);
  const b = ship.brain;
  const target = world.ships.find((s) => s.team !== ship.team && s.alive && s.id === world.playerId);
  if (!target) return cmd;

  if (b.side === undefined) {
    b.side = world.rng.next() < 0.5 ? -1 : 1;
    b.sideTimer = world.rng.range(ai.strafeSwitchMin, ai.strafeSwitchMax);
    b.burstLeft = 0;
    b.burstCd = world.rng.range(0.2, ai.burstCooldown);
  }
  b.sideTimer -= DT;
  if (b.sideTimer <= 0) {
    b.side = -b.side;
    b.sideTimer = world.rng.range(ai.strafeSwitchMin, ai.strafeSwitchMax);
  }

  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = length(dx, dy) || 1;
  const toTarget = Math.atan2(dy, dx);

  // --- Movement direction.
  let mx = 0;
  let my = 0;
  if (dist > ai.leashRange) {
    mx = dx / dist;
    my = dy / dist;
    cmd.boost = true;
  } else if (dist > ai.orbitRange + ai.strafeBand) {
    // Strafing pass: head for a point beside the target.
    const px = target.x - (dy / dist) * ai.passOffset * b.side - ship.x;
    const py = target.y + (dx / dist) * ai.passOffset * b.side - ship.y;
    const d = length(px, py) || 1;
    mx = px / d;
    my = py / d;
  } else {
    const off = dist > ai.orbitRange ? ai.approachAngle : dist > ai.minRange ? ai.orbitAngle : ai.escapeAngle;
    const heading = toTarget + off * b.side;
    mx = Math.cos(heading);
    my = Math.sin(heading);
  }

  // --- Separation: steer away from allies that are too close.
  const sep = separation(world, ship, ai.separationRange);
  mx += sep.x * ai.separationWeight;
  my += sep.y * ai.separationWeight;
  const m = length(mx, my);
  if (m > 0) {
    cmd.moveX = mx / m;
    cmd.moveY = my / m;
  }

  // --- Aim with lead: where the target will be when the shot arrives. Shots carry part of
  // the Raider's own velocity, so subtract that from the target's relative motion.
  const shotSpeed = ship.data.primary?.chain[0]?.speed ?? 500;
  const inherit = ship.data.primary?.inheritVelocity ?? 0;
  const t = dist / shotSpeed;
  const aimX = dx + (target.vx - ship.vx * inherit) * t;
  const aimY = dy + (target.vy - ship.vy * inherit) * t;
  const aimAtTarget = Math.atan2(aimY, aimX) + (world.rng.next() - 0.5) * 2 * ai.aimJitter;
  const facingTarget = Math.abs(wrapAngle(aimAtTarget - ship.angle)) <= ai.fireCone;

  // --- Bursts: when ready (and within leash range), turn to the player; fire `burstShots`
  // shots, but only while facing them; then wait `burstCooldown` and fly nose-first again.
  const shotDelay = ship.data.primary?.chain[0]?.delay ?? 0.12;
  if (b.burstLeft <= 0) {
    b.burstCd -= DT;
    if (b.burstCd <= 0 && dist <= ai.leashRange) b.burstLeft = ai.burstShots;
  }
  const attacking = b.burstLeft > 0;
  cmd.aim = attacking ? aimAtTarget : Math.atan2(cmd.moveY || ship.vy, cmd.moveX || ship.vx);
  if (attacking && facingTarget) {
    cmd.fire = true;
    b.burstLeft -= DT / shotDelay;
    if (b.burstLeft <= 0) b.burstCd = ai.burstCooldown;
  }
  return cmd;
}

/**
 * Sum of pushes away from same-team ships closer than `range`, stronger when closer.
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 * @param {number} range
 */
export function separation(world, ship, range) {
  let x = 0;
  let y = 0;
  for (const other of world.ships) {
    if (other === ship || !other.alive || other.team !== ship.team) continue;
    const dx = ship.x - other.x;
    const dy = ship.y - other.y;
    const d = length(dx, dy);
    if (d >= range) continue;
    if (d < 0.001) {
      // Exactly on top of each other: split by id order so the result stays deterministic.
      x += ship.id < other.id ? 1 : -1;
      continue;
    }
    const push = 1 - d / range;
    x += (dx / d) * push;
    y += (dy / d) * push;
  }
  return { x, y };
}

// ---------------------------------------------------------------------------
// M3 enemies. Their attacks are `charged` shots with a telegraph (see systems/telegraphs.js):
// the AI holds `charge` until the charge is full, then releases it, so the warning always
// runs its full time before anything fires.

/** @param {import('../world.js').World} world @param {import('../entities.js').Ship} ship */
function playerTarget(world, ship) {
  return world.ships.find((s) => s.team !== ship.team && s.alive && s.id === world.playerId);
}

/**
 * Angle to aim at so a shot of `speed` meets the target (straight-line lead).
 * @param {import('../entities.js').Ship} ship @param {import('../entities.js').Ship} target @param {number} speed
 */
function leadAngle(ship, target, speed) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const t = speed > 0 ? length(dx, dy) / speed : 0;
  return Math.atan2(dy + target.vy * t, dx + target.vx * t);
}

/** True when the charged attack is full: release `charge` to fire it. @param {import('../entities.js').Ship} ship */
function chargeFull(ship) {
  const charged = ship.data.primary?.charged;
  return !!charged && ship.weapon.chargeTimer >= charged.chargeTime - 1e-9;
}

/**
 * Set the move command to a heading plus separation from allies.
 * @param {import('../commands.js').Command} cmd @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship @param {number} heading @param {number} strength 0..1
 */
function moveAlong(cmd, world, ship, heading, strength = 1) {
  const ai = /** @type {Record<string, number>} */ (ship.data.ai);
  const sep = separation(world, ship, ai.separationRange ?? 0);
  const mx = Math.cos(heading) * strength + sep.x * (ai.separationWeight ?? 0);
  const my = Math.sin(heading) * strength + sep.y * (ai.separationWeight ?? 0);
  const m = length(mx, my);
  if (m > 0.05) {
    cmd.moveX = mx / Math.max(1, m);
    cmd.moveY = my / Math.max(1, m);
  }
}

/** Flip the strafing side on a random timer. @param {import('../world.js').World} world @param {Record<string, any>} b @param {Record<string, number>} ai */
function updateSide(world, b, ai) {
  if (b.side === undefined) {
    b.side = world.rng.next() < 0.5 ? -1 : 1;
    b.sideTimer = world.rng.range(ai.strafeSwitchMin ?? 2, ai.strafeSwitchMax ?? 4);
  }
  b.sideTimer -= DT;
  if (b.sideTimer <= 0) {
    b.side = -b.side;
    b.sideTimer = world.rng.range(ai.strafeSwitchMin ?? 2, ai.strafeSwitchMax ?? 4);
  }
}

/**
 * Gunboat: slow ranged pressure. Holds preferredRange (+/- rangeBand), sidesteps, turns to
 * face you; when its nose is within fireCone it glows (charge) and fires a fan of slow pellets,
 * sometimes two fans in a row.
 * @param {import('../world.js').World} world @param {import('../entities.js').Ship} ship
 */
function gunboat(world, ship) {
  const cmd = idleCommand();
  const ai = /** @type {Record<string, number>} */ (ship.data.ai);
  const b = ship.brain;
  const target = playerTarget(world, ship);
  if (!target) return cmd;
  updateSide(world, b, ai);
  if (b.attackCd === undefined) {
    b.attackCd = world.rng.range(0.8, ai.attackCooldown);
    b.volleyLeft = 0;
  }

  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = length(dx, dy) || 1;
  const toTarget = Math.atan2(dy, dx);
  if (dist > ai.leashRange) moveAlong(cmd, world, ship, toTarget);
  else if (dist > ai.preferredRange + ai.rangeBand) moveAlong(cmd, world, ship, toTarget + b.side * 0.4);
  else if (dist < ai.preferredRange - ai.rangeBand) moveAlong(cmd, world, ship, toTarget + Math.PI - b.side * 0.4);
  else moveAlong(cmd, world, ship, toTarget + (b.side * Math.PI) / 2, 0.6);

  const charged = /** @type {NonNullable<typeof ship.data.primary>} */ (ship.data.primary).charged;
  cmd.aim = leadAngle(ship, target, charged?.speed ?? 300);
  const facing = Math.abs(wrapAngle(cmd.aim - ship.angle)) <= ai.fireCone;

  if (ship.weapon.chargeTimer > 0) {
    if (chargeFull(ship)) b.volleyLeft -= 1; // release: the fan fires this tick
    else cmd.charge = true;
  } else {
    b.attackCd -= DT;
    if (b.volleyLeft <= 0 && b.attackCd <= 0 && dist <= ai.fireRange && facing) {
      b.volleyLeft = world.rng.next() < ai.doubleChance ? 2 : 1;
      b.attackCd = ai.attackCooldown;
    }
    if (b.volleyLeft > 0) cmd.charge = true;
  }
  return cmd;
}

/**
 * Lancer: sniper. Repositions to a new angle around you at standoffRange, then stops and
 * aims: a sight line tracks you, locks for the last moments, and a fast heavy lance fires
 * along it. Then it moves to a new spot.
 * @param {import('../world.js').World} world @param {import('../entities.js').Ship} ship
 */
function lancer(world, ship) {
  const cmd = idleCommand();
  const ai = /** @type {Record<string, number>} */ (ship.data.ai);
  const b = ship.brain;
  const target = playerTarget(world, ship);
  if (!target) return cmd;
  if (b.state === undefined) {
    b.side = world.rng.next() < 0.5 ? -1 : 1;
    b.state = 'reposition';
    b.timer = world.rng.range(0.6, ai.repositionTime);
    b.spotAngle = Math.atan2(ship.y - target.y, ship.x - target.x);
  }

  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = length(dx, dy) || 1;
  const charged = /** @type {NonNullable<typeof ship.data.primary>} */ (ship.data.primary).charged;
  cmd.aim = leadAngle(ship, target, charged?.speed ?? 1000);

  if (b.state === 'aim') {
    cmd.brake = true; // hold still while aiming
    if (chargeFull(ship)) {
      // Release: the lance fires this tick. Next: a new spot further round.
      b.state = 'reposition';
      b.timer = ai.repositionTime + ai.attackCooldown;
      b.side = world.rng.next() < 0.5 ? -1 : 1;
      b.spotAngle = Math.atan2(ship.y - target.y, ship.x - target.x) + b.side * world.rng.range(ai.repositionAngleMin, ai.repositionAngleMax);
    } else {
      cmd.charge = true;
    }
    return cmd;
  }

  // Reposition: fly to the spot (it follows the player), boosting if it's far.
  const sx = target.x + Math.cos(b.spotAngle) * ai.standoffRange - ship.x;
  const sy = target.y + Math.sin(b.spotAngle) * ai.standoffRange - ship.y;
  const toSpot = length(sx, sy);
  if (dist < ai.minRange) moveAlong(cmd, world, ship, Math.atan2(-dy, -dx));
  else if (toSpot > 30) moveAlong(cmd, world, ship, Math.atan2(sy, sx), Math.min(1, toSpot / 120));
  cmd.boost = toSpot > 350;
  b.timer -= DT;
  if (b.timer <= 0 && dist <= ai.fireRange && dist >= ai.minRange * 0.8) {
    b.state = 'aim';
    cmd.charge = true;
  }
  return cmd;
}

/**
 * Swarm Drone: flies at you with a slight weave; within armRange it brakes while still
 * creeping toward you (slower than your cruise speed) and blinks red (red zone), then
 * explodes, destroying itself. Counter: fly or dash out of the zone, or shoot it first.
 * @param {import('../world.js').World} world @param {import('../entities.js').Ship} ship
 */
function drone(world, ship) {
  const cmd = idleCommand();
  const ai = /** @type {Record<string, number>} */ (ship.data.ai);
  const b = ship.brain;
  const target = playerTarget(world, ship);
  if (!target) return cmd;
  if (b.phase === undefined) b.phase = world.rng.range(0, TAU);

  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = length(dx, dy);
  const armed = ship.weapon.chargeTimer > 0;
  if (armed || dist <= ai.armRange) {
    // Brake + thrust = a slow creep toward the target (thrust / total drag, in px/s).
    cmd.brake = true;
    if (dist > 20) {
      cmd.moveX = dx / dist;
      cmd.moveY = dy / dist;
    }
    if (!armed || !chargeFull(ship)) cmd.charge = true; // release when full = explode
    return cmd;
  }
  // Weave on the way in, but fly straight for the last stretch so the lunge lines up.
  const weave = ai.weave * Math.min(1, Math.max(0, (dist - ai.armRange) / 200));
  const heading = leadAngle(ship, target, ship.flight.maxSpeed) + Math.sin(world.tick * 0.08 + b.phase) * weave;
  moveAlong(cmd, world, ship, heading);
  cmd.aim = heading;
  return cmd;
}
