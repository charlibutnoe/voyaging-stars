// @ts-check
// World state and the tick function. tickWorld() is the only way the game advances.

import { createRng } from '../core/rng.js';
import { TAU } from '../core/math.js';
import { idleCommand } from './commands.js';
import { createAsteroid, createShip } from './entities.js';
import { updateShipMovement } from './systems/movement.js';
import { resolveAsteroidCollisions } from './systems/collisions.js';
import { updateWeapons } from './systems/weapons.js';
import { updateProjectiles } from './systems/projectiles.js';
import { updateShields } from './systems/damage.js';
import { startDodgeWatches, updateGraze } from './systems/graze.js';
import { runEnemyAI } from './ai/enemyAI.js';
import { updateKit } from './systems/kit.js';
import { setupArena, updateArena } from './arena.js';

/**
 * @param {{
 *   seed: number,
 *   playerShip: import('./entities.js').ShipData,
 *   catalog?: Record<string, import('./entities.js').ShipData>,
 *   arena?: boolean,
 *   asteroids?: number,
 * }} opts
 */
export function createWorld({ seed, playerShip, catalog = {}, arena = false, asteroids = 70 }) {
  const rng = createRng(seed);
  const player = createShip('player', playerShip, 0, 0, -Math.PI / 2, 'player');

  const world = {
    seed,
    rng,
    tick: 0,
    nextId: 1,
    playerId: player.id,
    catalog,
    /** @type {Array<import('./entities.js').Ship>} */
    ships: [player],
    /** @type {Array<import('./entities.js').Projectile>} */
    projectiles: [],
    /** @type {Array<import('./entities.js').Asteroid>} */
    asteroids: [],
    /** Area blasts that went off this tick (cleared every tick). */
    /** @type {Array<{ ownerId: string, team: string, x: number, y: number, radius: number, heavy: boolean, hitIds: string[] }>} */
    blasts: [],
    /** Events produced during the last tick(s); drained by main.js. */
    /** @type {Array<import('../core/events.js').GameEvent>} */
    events: [],
    /** Debug rules (god mode). */
    rules: { invulnerableIds: /** @type {Set<string>} */ (new Set()) },
    /** @type {ReturnType<typeof makeArenaState> | null} */
    arena: null,
    /**
     * Create a ship from the catalog and add it to the world.
     * @param {string} dataId @param {number} x @param {number} y @param {'player' | 'enemy'} team
     */
    spawnShip(dataId, x, y, team) {
      const data = world.catalog[dataId];
      if (!data) throw new Error(`unknown ship data: ${dataId}`);
      const ship = createShip(`${dataId}${world.nextId++}`, data, x, y, 0, team);
      world.ships.push(ship);
      return ship;
    },
  };

  populateAsteroids(world, asteroids);
  if (arena) setupArena(world);
  return world;
}

/** Only used for the type of world.arena. */
function makeArenaState() {
  return {
    dummyTimers: /** @type {number[]} */ ([]),
    dummyIds: /** @type {Array<string | null>} */ ([]),
    waveTimer: 0,
    autoWaves: true,
    groupIndex: 0,
    playerRespawnTimer: 0,
  };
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
    const dist = rng.range(550, 2600);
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
 * @param {Record<string, import('./commands.js').Command>} commands  keyed by ship id (players);
 *        ships without a command are driven by their AI (if any)
 * @param {number} dt
 */
export function tickWorld(world, commands, dt) {
  world.tick++;
  world.blasts.length = 0;

  for (const ship of world.ships) {
    ship.prev.x = ship.x;
    ship.prev.y = ship.y;
    ship.prev.angle = ship.angle;
    if (!ship.alive) continue;

    const pilot = commands[ship.id] ?? (ship.data.ai ? runEnemyAI(world, ship) : idleCommand());
    const cmd = updateKit(world, ship, pilot, dt); // abilities may take over the controls
    updateShipMovement(ship, cmd, dt, world.events);
    updateWeapons(world, ship, cmd, dt);
    updateShields(ship, dt);
    resolveAsteroidCollisions(ship, world.asteroids, world.events);
  }

  startDodgeWatches(world);
  updateProjectiles(world, dt);
  updateGraze(world, dt);
  world.projectiles = world.projectiles.filter((p) => p.alive);

  // Destroyed enemies leave the world; the player stays (and respawns via the arena).
  world.ships = world.ships.filter((s) => s.alive || s.id === world.playerId);

  for (const a of world.asteroids) a.angle += a.spin * dt;

  updateArena(world, dt);
}

/** @param {World} world */
export function getPlayer(world) {
  const p = world.ships.find((s) => s.id === world.playerId);
  if (!p) throw new Error('player ship missing');
  return p;
}
