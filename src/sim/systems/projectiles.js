// @ts-check
// Projectile movement and hits. Uses a swept check (segment vs circle) so fast
// shots like the Rail Lance can't skip through a target between ticks.

import { applyDamage } from './damage.js';
import { getHitRadius } from './movement.js';

/**
 * @param {import('../world.js').World} world
 * @param {number} dt
 */
export function updateProjectiles(world, dt) {
  for (const p of world.projectiles) {
    if (!p.alive) continue;
    p.prevX = p.x;
    p.prevY = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      p.alive = false;
      continue;
    }

    // Asteroids block shots.
    for (const a of world.asteroids) {
      if (segmentHitsCircle(p.prevX, p.prevY, p.x, p.y, a.x, a.y, a.radius + p.radius)) {
        p.alive = false;
        world.events.push({ type: 'impact', x: p.x, y: p.y, kind: p.shotKind });
        break;
      }
    }
    if (!p.alive) continue;

    for (const ship of world.ships) {
      if (!ship.alive || ship.team === p.team || p.hitIds.includes(ship.id)) continue;
      const r = getHitRadius(ship) + p.radius;
      if (!segmentHitsCircle(p.prevX, p.prevY, p.x, p.y, ship.x, ship.y, r)) continue;

      p.hitIds.push(ship.id);
      applyDamage(ship, p.damage, { x: p.x, y: p.y, tick: world.tick, sourceId: p.ownerId, kind: p.shotKind }, world.events, world.rules);
      if (p.knockback > 0) {
        const speed = Math.hypot(p.vx, p.vy) || 1;
        ship.vx += (p.vx / speed) * p.knockback;
        ship.vy += (p.vy / speed) * p.knockback;
      }
      p.pierceLeft -= 1;
      if (p.pierceLeft <= 0) {
        p.alive = false;
        break;
      }
    }
  }
  // Dead projectiles are removed by tickWorld after the graze check.
}

/**
 * Does the segment (x1,y1)-(x2,y2) pass within r of (cx,cy)?
 * @param {number} x1 @param {number} y1 @param {number} x2 @param {number} y2
 * @param {number} cx @param {number} cy @param {number} r
 */
export function segmentHitsCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq > 0 ? ((cx - x1) * dx + (cy - y1) * dy) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  const px = x1 + dx * t - cx;
  const py = y1 + dy * t - cy;
  return px * px + py * py <= r * r;
}
