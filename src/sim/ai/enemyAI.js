// @ts-check
// Enemy AI. Like the keyboard, AI only produces Commands; the same flight and
// weapon systems then run for every ship. Randomness uses world.rng (deterministic).

import { idleCommand } from '../commands.js';
import { length, wrapAngle } from '../../core/math.js';
import { DT } from '../../core/loop.js';

/**
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 * @returns {import('../commands.js').Command}
 */
export function runEnemyAI(world, ship) {
  const type = ship.data.ai?.type;
  if (type === 'raider') return raider(world, ship);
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
