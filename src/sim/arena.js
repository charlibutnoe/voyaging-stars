// @ts-check
// M2 test arena: target dummies near spawn that respawn, groups of Raiders that
// keep coming, and player respawn. Replaced by the real wave system in M8.

import { TAU } from '../core/math.js';

const DUMMY_SPOTS = [
  { x: 220, y: -260 },
  { x: -220, y: -260 },
  { x: 0, y: -420 },
];
const RAIDER_GROUP = 3;
const RAIDER_DELAY = 4;
const PLAYER_RESPAWN = 2.5;

/** @param {import('./world.js').World} world */
export function setupArena(world) {
  world.arena = {
    dummyTimers: DUMMY_SPOTS.map(() => 0),
    dummyIds: DUMMY_SPOTS.map(() => /** @type {string | null} */ (null)),
    raiderTimer: 3,
    autoRaiders: true,
    playerRespawnTimer: 0,
  };
  DUMMY_SPOTS.forEach((_, i) => spawnDummy(world, i));
}

/**
 * @param {import('./world.js').World} world
 * @param {number} dt
 */
export function updateArena(world, dt) {
  const arena = world.arena;
  if (!arena) return;

  // Dummies respawn some seconds after being destroyed.
  DUMMY_SPOTS.forEach((_, i) => {
    const id = arena.dummyIds[i];
    const exists = id && world.ships.some((s) => s.id === id && s.alive);
    if (exists) return;
    arena.dummyTimers[i] -= dt;
    if (arena.dummyTimers[i] <= 0) spawnDummy(world, i);
  });

  // A new group of Raiders some seconds after the last one is gone.
  const raidersLeft = world.ships.some((s) => s.alive && s.dataId === 'raider');
  if (!raidersLeft && arena.autoRaiders) {
    arena.raiderTimer -= dt;
    if (arena.raiderTimer <= 0) {
      spawnRaiderGroup(world, RAIDER_GROUP);
      arena.raiderTimer = RAIDER_DELAY;
    }
  }

  // Player respawn at the start point with full health.
  const player = world.ships.find((s) => s.id === world.playerId);
  if (player && !player.alive) {
    if (arena.playerRespawnTimer <= 0) arena.playerRespawnTimer = PLAYER_RESPAWN;
    arena.playerRespawnTimer -= dt;
    if (arena.playerRespawnTimer <= 0) {
      const h = player.health;
      Object.assign(player, { alive: true, x: 0, y: 0, vx: 0, vy: 0 });
      player.prev.x = 0;
      player.prev.y = 0;
      h.hull = h.hullMax;
      h.shield = h.shieldMax;
      h.barrier = 0;
      player.weapon.queue.length = 0;
      world.events.push({ type: 'respawn', id: player.id });
    }
  }
}

/**
 * @param {import('./world.js').World} world
 * @param {number} count
 */
export function spawnRaiderGroup(world, count) {
  const player = world.ships.find((s) => s.id === world.playerId);
  const cx = player?.x ?? 0;
  const cy = player?.y ?? 0;
  const base = world.rng.range(0, TAU);
  for (let i = 0; i < count; i++) {
    const a = base + (i - (count - 1) / 2) * 0.35;
    const ship = world.spawnShip('raider', cx + Math.cos(a) * 750, cy + Math.sin(a) * 750, 'enemy');
    ship.angle = a + Math.PI;
    ship.prev.angle = ship.angle;
  }
  world.events.push({ type: 'wave', count });
}

/** @param {import('./world.js').World} world @param {number} i */
function spawnDummy(world, i) {
  const spot = DUMMY_SPOTS[i];
  const ship = world.spawnShip('dummy', spot.x, spot.y, 'enemy');
  if (world.arena) {
    world.arena.dummyIds[i] = ship.id;
    world.arena.dummyTimers[i] = ship.data.respawn ?? 4;
  }
}
