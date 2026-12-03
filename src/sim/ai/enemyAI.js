// @ts-check
// Enemy AI. Like the keyboard, AI only produces Commands; the same flight and
// weapon systems then run for every ship. Randomness uses world.rng (deterministic).

import { idleCommand } from '../commands.js';
import { length } from '../../core/math.js';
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
 * Raider: hit-and-run strafing passes. Approach on an offset line, fire a short
 * burst while passing, break off and loop back. (docs/enemies/01-first-roster.md)
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 */
function raider(world, ship) {
  const cmd = idleCommand();
  const ai = /** @type {Record<string, number>} */ (ship.data.ai);
  const b = ship.brain;
  const target = world.ships.find((s) => s.team !== ship.team && s.alive && s.id === world.playerId);
  if (!target) return cmd;

  if (!b.state) {
    b.state = 'approach';
    b.side = world.rng.next() < 0.5 ? -1 : 1;
    b.timer = 0;
  }
  b.timer -= DT;

  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = length(dx, dy) || 1;
  const shotSpeed = ship.data.primary?.chain[0]?.speed ?? 500;

  // Aim with lead (where the target will be when the shot arrives) plus a little error.
  const t = dist / shotSpeed;
  const aimX = target.x + target.vx * t - ship.x;
  const aimY = target.y + target.vy * t - ship.y;
  cmd.aim = Math.atan2(aimY, aimX) + (world.rng.next() - 0.5) * 2 * ai.aimJitter;

  // Point beside the target, so passes cross instead of ramming.
  const sideX = (-dy / dist) * 140 * b.side;
  const sideY = (dx / dist) * 140 * b.side;

  if (b.state === 'approach') {
    steer(cmd, ship, target.x + sideX, target.y + sideY);
    if (dist < ai.engageRange && b.timer <= 0) {
      b.state = 'attack';
      const step = ship.data.primary?.chain[0];
      b.timer = ai.burstShots * (step?.delay ?? 0.12);
    }
  } else if (b.state === 'attack') {
    steer(cmd, ship, target.x + sideX, target.y + sideY);
    cmd.fire = true;
    if (b.timer <= 0) {
      b.state = 'breakoff';
      b.timer = ai.breakOffTime;
      // Fly away at an angle, then come back from a new side.
      b.exitX = ship.x - (dx / dist) * 400 + sideX * 2;
      b.exitY = ship.y - (dy / dist) * 400 + sideY * 2;
    }
  } else if (b.state === 'breakoff') {
    steer(cmd, ship, b.exitX, b.exitY);
    cmd.boost = b.timer > ai.breakOffTime * 0.5;
    if (b.timer <= 0) {
      b.state = 'approach';
      b.side = world.rng.next() < 0.5 ? -1 : 1;
      b.timer = ai.burstCooldown;
    }
  }
  return cmd;
}

/**
 * Set the move direction toward a point.
 * @param {import('../commands.js').Command} cmd
 * @param {import('../entities.js').Ship} ship
 * @param {number} x @param {number} y
 */
function steer(cmd, ship, x, y) {
  const dx = x - ship.x;
  const dy = y - ship.y;
  const d = length(dx, dy);
  if (d < 1) return;
  cmd.moveX = dx / d;
  cmd.moveY = dy / d;
}
