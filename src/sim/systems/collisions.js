// @ts-check
// Ships bump off asteroids (no damage yet; damage arrives in M2).

const RESTITUTION = 0.45;

/**
 * @param {import('../entities.js').Ship} ship
 * @param {Array<import('../entities.js').Asteroid>} asteroids
 * @param {Array<import('../../core/events.js').GameEvent>} events
 */
export function resolveAsteroidCollisions(ship, asteroids, events) {
  const br = ship.flight.bodyRadius;
  for (const a of asteroids) {
    const dx = ship.x - a.x;
    const dy = ship.y - a.y;
    const minDist = a.radius + br;
    const distSq = dx * dx + dy * dy;
    if (distSq >= minDist * minDist) continue;

    const dist = Math.sqrt(distSq) || 0.0001;
    const nx = dx / dist;
    const ny = dy / dist;
    // Push the ship out of the asteroid.
    ship.x = a.x + nx * minDist;
    ship.y = a.y + ny * minDist;
    // Bounce: reflect the velocity component going into the asteroid.
    const vn = ship.vx * nx + ship.vy * ny;
    if (vn < 0) {
      ship.vx -= (1 + RESTITUTION) * vn * nx;
      ship.vy -= (1 + RESTITUTION) * vn * ny;
      events.push({ type: 'bump', id: ship.id, x: ship.x - nx * br, y: ship.y - ny * br, strength: -vn });
    }
  }
}
