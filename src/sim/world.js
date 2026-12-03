// @ts-check
// World state and the tick function. tickWorld() is the only way the game advances.

import { createRng } from '../core/rng.js';
import { TAU } from '../core/math.js';
import { idleCommand } from './commands.js';
import { createAsteroid, createShip } from './entities.js';
import { updateShipMovement } from './systems/movement.js';
import { resolveAsteroidCollisions } from './systems/collisions.js';

/**
 * @param {{ seed: number, playerShip: { id: string, name: string, flight: import('./entities.js').FlightStats } }} opts
 */
export function createWorld({ seed, playerShip }) {
  const rng = createRng(seed);
  const player = createShip('player', playerShip, 0, 0, -Math.PI / 2);

  const world = {
    seed,
    rng,
    tick: 0,
    playerId: player.id,
    /** @type {Array<import('./entities.js').Ship>} */
    ships: [player],
    /** @type {Array<import('./entities.js').Asteroid>} */
    asteroids: [],
    /** Events produced during the last tick(s); drained by main.js. */
    /** @type {Array<import('../core/events.js').GameEvent>} */
    events: [],
  };

  populateAsteroids(world, 70);
  return world;
}

/** @typedef {ReturnType<typeof createWorld>} World */

/**
 * Scatter asteroids around the spawn point, leaving the middle clear.
 * @param {World} world @param {number} count
 */
function populateAsteroids(world, count) {
  const { rng } = world;
  let attempts = 0;
  while (world.asteroids.length < count && attempts < count * 20) {
    attempts++;
    const dist = rng.range(350, 2600);
    const ang = rng.range(0, TAU);
    const radius = rng.range(18, 70);
    const x = Math.cos(ang) * dist;
    const y = Math.sin(ang) * dist;
    const overlaps = world.asteroids.some((a) => {
      const gap = a.radius + radius + 60;
      return (a.x - x) ** 2 + (a.y - y) ** 2 < gap * gap;
    });
    if (!overlaps) world.asteroids.push(createAsteroid(`ast${world.asteroids.length}`, rng, x, y, radius));
  }
}

/**
 * Advance the world by one fixed step.
 * @param {World} world
 * @param {Record<string, import('./commands.js').Command>} commands  keyed by ship id
 * @param {number} dt
 */
export function tickWorld(world, commands, dt) {
  world.tick++;

  for (const ship of world.ships) {
    ship.prev.x = ship.x;
    ship.prev.y = ship.y;
    ship.prev.angle = ship.angle;
    const cmd = commands[ship.id] ?? idleCommand();
    updateShipMovement(ship, cmd, dt, world.events);
    resolveAsteroidCollisions(ship, world.asteroids, world.events);
  }

  for (const a of world.asteroids) a.angle += a.spin * dt;
}

/** @param {World} world */
export function getPlayer(world) {
  const p = world.ships.find((s) => s.id === world.playerId);
  if (!p) throw new Error('player ship missing');
  return p;
}
