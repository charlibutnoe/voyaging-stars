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
 * Raider: aggressive skirmisher that stays close (revised after the M2 playtest).
 * - Far (beyond leashRange): boost straight back toward the player.
 * - Mid range: make strafing passes on a line just beside the player.
 * - Close (inside orbitRange): circle the player, sliding outward a little.
 * It fires bursts on a cooldown in every state, always aiming with lead.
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
    b.burstLeft = 0;
    b.burstCd = world.rng.range(0.2, ai.burstCooldown);
  }
  if (world.rng.next() < ai.switchSideChance) b.side = -b.side; // be less predictable

  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = length(dx, dy) || 1;
  const nx = dx / dist; // unit vector toward the target
  const ny = dy / dist;

  // Aim with lead (where the target will be when the shot arrives) plus a little error.
  const shotSpeed = ship.data.primary?.chain[0]?.speed ?? 500;
  const t = dist / shotSpeed;
  const aimX = target.x + target.vx * t - ship.x;
  const aimY = target.y + target.vy * t - ship.y;
  cmd.aim = Math.atan2(aimY, aimX) + (world.rng.next() - 0.5) * 2 * ai.aimJitter;

  // Movement.
  if (dist > ai.leashRange) {
    cmd.moveX = nx;
    cmd.moveY = ny;
    cmd.boost = true;
  } else if (dist > ai.orbitRange) {
    // Strafing pass: aim the flight path at a point beside the target.
    steer(cmd, ship, target.x - ny * ai.passOffset * b.side, target.y + nx * ai.passOffset * b.side);
  } else {
    // Orbit: mostly sideways, a little outward so it doesn't ram.
    const tx = -ny * b.side;
    const ty = nx * b.side;
    const mx = tx * 0.9 - nx * 0.35;
    const my = ty * 0.9 - ny * 0.35;
    const m = length(mx, my) || 1;
    cmd.moveX = mx / m;
    cmd.moveY = my / m;
  }

  // Bursts: fire `burstShots` shots, wait `burstCooldown`, repeat. Only within leash range.
  const step = ship.data.primary?.chain[0];
  const shotDelay = step?.delay ?? 0.12;
  if (b.burstLeft > 0) {
    cmd.fire = true;
    b.burstLeft -= DT / shotDelay;
    if (b.burstLeft <= 0) b.burstCd = ai.burstCooldown;
  } else {
    b.burstCd -= DT;
    if (b.burstCd <= 0 && dist <= ai.leashRange) b.burstLeft = ai.burstShots;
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
